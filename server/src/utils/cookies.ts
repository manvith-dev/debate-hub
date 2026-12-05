import type { Response, CookieOptions } from "express";

import { env } from "../config/env.js";
import { REFRESH_TOKEN_TTL } from "../services/token.service.js";

const COOKIE_NAME = "refreshToken";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
};

export function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie(COOKIE_NAME, refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_TTL * 1000,
  });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}
