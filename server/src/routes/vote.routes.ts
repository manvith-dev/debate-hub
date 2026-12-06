import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  voteOnArgument,
  voteOnDebate,
  getArgumentVotes,
  getMyVotes,
} from "../controllers/vote.controller.js";

import { getDebateResults } from "../controllers/result.controller.js";

const router = Router();

// Protected endpoints

router.post("/arguments/:id/vote", authenticate, voteOnArgument);

router.post("/debates/:id/vote", authenticate, voteOnDebate);

router.get("/debates/:id/my-votes", authenticate, getMyVotes);

// Public endpoints

router.get("/debates/:id/argument-votes", getArgumentVotes);

router.get("/debates/:id/results", getDebateResults);

export default router;
