import bcrypt from "bcrypt";
import { Types } from "mongoose";

import { User } from "../models/user.model.js";
import { Session } from "../models/session.model.js";
import { ApiError } from "../utils/ApiError.js";

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  REFRESH_TOKEN_TTL,
} from "./token.service.js";

import type {
  RegisterInput,
  LoginInput,
} from "../validators/auth.validator.js";

export async function registerUser(input: RegisterInput) {
  const existingUser = await User.findOne({
    $or: [{ email: input.email }, { username: input.username }],
  });

  if (existingUser) {
    throw new ApiError(409, "Email or username already exists");
  }

  const hashedPassword = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    name: input.name,
    username: input.username,
    email: input.email,
    password: hashedPassword,
  });

  return user.toJSON();
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({
    email: input.email,
  }).select("+password");

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const sessionId = new Types.ObjectId();
  const userId = user._id.toString();

  const accessToken = generateAccessToken(userId, sessionId.toString());

  const refreshToken = generateRefreshToken(userId, sessionId.toString());

  await Session.create({
    _id: sessionId,
    userId: user._id,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL * 1000),
  });

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
}

export async function refreshSession(refreshToken: string) {
  let payload;

  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, "Invalid refresh token");
  }

  const { userId, sessionId } = payload;

  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  const newRefreshToken = generateRefreshToken(userId, sessionId);

  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      userId,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        refreshTokenHash: hashToken(newRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL * 1000),
      },
    },
    { returnDocument: "after" },
  );

  if (!session) {
    throw new ApiError(401, "Invalid or expired session");
  }

  const accessToken = generateAccessToken(userId, sessionId);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logoutUser(refreshToken: string) {
  let payload;

  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    return;
  }

  await Session.deleteOne({
    _id: payload.sessionId,
    userId: payload.userId,
    refreshTokenHash: hashToken(refreshToken),
  });
}
