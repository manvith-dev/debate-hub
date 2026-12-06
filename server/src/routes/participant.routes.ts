import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  joinDebate,
  leaveDebate,
  getParticipation,
  getParticipants,
} from "../controllers/participant.controller.js";

const router = Router();

router.get("/:id/participants", getParticipants);

router.get("/:id/participation", authenticate, getParticipation);

router.post("/:id/join", authenticate, joinDebate);

router.post("/:id/leave", authenticate, leaveDebate);

export default router;
