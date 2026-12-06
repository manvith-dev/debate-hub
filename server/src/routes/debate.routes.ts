import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  createDebate,
  getDebates,
  getDebate,
  updateDebate,
  deleteDebate,
  getDailyDebate,
  getDailyDebateHistory,
} from "../controllers/debate.controller.js";

const router = Router();

// Public routes

router.get("/", getDebates);

router.get("/daily", getDailyDebate);

router.get("/daily/history", getDailyDebateHistory);

router.get("/:id", getDebate);

// Protected routes

router.post("/", authenticate, createDebate);

router.patch("/:id", authenticate, updateDebate);

router.delete("/:id", authenticate, deleteDebate);

export default router;
