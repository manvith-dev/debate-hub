import * as participantService from "../services/participant.service.js";

import {
  joinDebateSchema,
  paginationSchema,
} from "../validators/participant.validator.js";

import { notifyDebateChanged } from "../sockets/socket.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const joinDebate = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const input = joinDebateSchema.parse(req.body);

  const participant = await participantService.joinDebate(
    debateId,
    req.user!.userId,
    input,
  );

  notifyDebateChanged(debateId, "participants");

  res.json({
    success: true,
    message: "Debate joined successfully",
    data: participant,
  });
});

export const leaveDebate = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  await participantService.leaveDebate(debateId, req.user!.userId);

  notifyDebateChanged(debateId, "participants");

  res.json({
    success: true,
    message: "Debate left successfully",
  });
});

export const getParticipation = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const participation = await participantService.getParticipation(
    debateId,
    req.user!.userId,
  );

  res.json({
    success: true,
    data: participation,
  });
});

export const getParticipants = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const query = paginationSchema.parse(req.query);

  const result = await participantService.getParticipants(debateId, query);

  res.json({
    success: true,
    data: result,
  });
});
