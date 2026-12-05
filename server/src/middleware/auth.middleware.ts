import type { Request, Response, NextFunction } from "express";

import { verifyAccessToken } from "../services/token.service.js";

import { Session } from "../models/session.model.js";
import { ApiError } from "../utils/ApiError.js";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return next(new ApiError(401, "Authentication required"));
  }

  const token = authHeader.slice(7);

  let payload;

  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new ApiError(401, "Invalid or expired access token"));
  }

  try {
    const session = await Session.exists({
      _id: payload.sessionId,
      userId: payload.userId,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      throw new ApiError(401, "Session expired or revoked");
    }

    req.user = {
      userId: payload.userId,
      sessionId: payload.sessionId,
    };

    next();
  } catch (error) {
    next(error);
  }
}
