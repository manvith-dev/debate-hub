import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  logout,
  refresh,
  getMe,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

import { env } from "../config/env.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

// Reject browser requests from unexpected origins.
router.use((req, res, next) => {
  const origin = req.get("origin");

  if (origin && origin !== env.CLIENT_URL) {
    res.status(403).json({
      success: false,
      message: "Origin not allowed",
    });
    return;
  }

  next();
});

router.post("/register", authLimiter, register);

router.post("/login", authLimiter, login);

router.post("/refresh", refresh);

router.post("/logout", logout);

router.get("/me", authenticate, getMe);

export default router;
