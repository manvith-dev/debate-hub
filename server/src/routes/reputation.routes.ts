import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  getLeaderboard,
  getPointHistory,
  getMyReputation,
} from "../controllers/reputation.controller.js";

import {
  getMyProfile,
  getPublicProfile,
  updateProfile,
} from "../controllers/profile.controller.js";

const router = Router();

// Public leaderboard.

router.get("/leaderboard", getLeaderboard);

// Authenticated user endpoints.

router.get("/users/me", authenticate, getMyProfile);

router.patch("/users/me", authenticate, updateProfile);

router.get("/users/me/reputation", authenticate, getMyReputation);

router.get("/users/me/points", authenticate, getPointHistory);

// Public user profile.

router.get("/users/:username", getPublicProfile);

export default router;
