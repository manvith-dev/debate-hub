import type { RequestHandler } from "express";

import { ApiError } from "../utils/ApiError.js";

export function validateOrigin(clientUrl: string): RequestHandler {
  const allowedOrigin = new URL(clientUrl).origin;

  return (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      return next();
    }

    const origin = req.get("origin");

    if (origin && origin !== allowedOrigin) {
      return next(new ApiError(403, "Request origin not allowed"));
    }

    next();
  };
}
