import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";
import { env } from "../config/env.js";

export const ACCESS_TOKEN_TTL = 15 * 60;

export const REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60;

interface TokenPayload {
  userId: string;
  sessionId: string;
  type: "access" | "refresh";
}

export function generateAccessToken(userId: string, sessionId: string) {
  return jwt.sign(
    { userId, sessionId, type: "access" },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: ACCESS_TOKEN_TTL,
      algorithm: "HS256",
      issuer: "debate-hub",
      audience: "debate-hub-client",
    },
  );
}

export function generateRefreshToken(userId: string, sessionId: string) {
  return jwt.sign(
    { userId, sessionId, type: "refresh" },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: REFRESH_TOKEN_TTL,
      algorithm: "HS256",
      issuer: "debate-hub",
      audience: "debate-hub-client",
      jwtid: randomUUID(),
    },
  );
}

function verifyToken(token: string, type: "access" | "refresh"): TokenPayload {
  const secret =
    type === "access" ? env.JWT_ACCESS_SECRET : env.JWT_REFRESH_SECRET;

  const payload = jwt.verify(token, secret, {
    algorithms: ["HS256"],
    issuer: "debate-hub",
    audience: "debate-hub-client",
  });

  if (
    typeof payload === "string" ||
    payload.type !== type ||
    typeof payload.userId !== "string" ||
    typeof payload.sessionId !== "string"
  ) {
    throw new Error("Invalid token payload");
  }

  return payload as unknown as TokenPayload;
}

export function verifyAccessToken(token: string) {
  return verifyToken(token, "access");
}

export function verifyRefreshToken(token: string) {
  return verifyToken(token, "refresh");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
