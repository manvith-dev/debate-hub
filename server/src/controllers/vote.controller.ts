import * as voteService from "../services/vote.service.js";

import {
  argumentVoteSchema,
  debateVoteSchema,
} from "../validators/vote.validator.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const voteOnArgument = asyncHandler(async (req, res) => {
  const argumentId = objectIdSchema.parse(req.params.id);

  const input = argumentVoteSchema.parse(req.body);

  const vote = await voteService.voteOnArgument(
    argumentId,
    req.user!.userId,
    input,
  );

  res.json({
    success: true,
    message: "Argument vote saved successfully",
    data: vote,
  });
});

export const voteOnDebate = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const input = debateVoteSchema.parse(req.body);

  const vote = await voteService.voteOnDebate(
    debateId,
    req.user!.userId,
    input,
  );

  res.json({
    success: true,
    message: "Debate vote saved successfully",
    data: vote,
  });
});

export const getArgumentVotes = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const votes = await voteService.getArgumentVotes(debateId);

  res.json({
    success: true,
    data: votes,
  });
});

export const getMyVotes = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const votes = await voteService.getMyVotes(debateId, req.user!.userId);

  res.json({
    success: true,
    data: votes,
  });
});
