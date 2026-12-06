import * as reputationService from "../services/reputation.service.js";

import { leaderboardSchema } from "../validators/reputation.validator.js";

import { paginationSchema } from "../validators/participant.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const getLeaderboard = asyncHandler(async (req, res) => {
  const query = leaderboardSchema.parse(req.query);

  const leaderboard = await reputationService.getLeaderboard(query);

  res.json({
    success: true,
    data: leaderboard,
  });
});

export const getPointHistory = asyncHandler(async (req, res) => {
  const query = paginationSchema.parse(req.query);

  const history = await reputationService.getPointHistory(
    req.user!.userId,
    query,
  );

  res.json({
    success: true,
    data: history,
  });
});

export const getMyReputation = asyncHandler(async (req, res) => {
  const reputation = await reputationService.getReputationSummary(
    req.user!.userId,
  );

  res.json({
    success: true,
    data: reputation,
  });
});
