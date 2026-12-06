import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  createArgument,
  getArguments,
  getArgumentTree,
  getArgument,
  getReplies,
  updateArgument,
  deleteArgument,
  getDebateStatistics,
} from "../controllers/argument.controller.js";

const router = Router();

// Debate-specific endpoints.

router.get("/debates/:id/arguments", getArguments);

router.get("/debates/:id/arguments/tree", getArgumentTree);

router.get("/debates/:id/stats", getDebateStatistics);

router.post("/debates/:id/arguments", authenticate, createArgument);

// Individual argument endpoints.

router.get("/arguments/:id", getArgument);

router.get("/arguments/:id/replies", getReplies);

router.patch("/arguments/:id", authenticate, updateArgument);

router.delete("/arguments/:id", authenticate, deleteArgument);

export default router;
