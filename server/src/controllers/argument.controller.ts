import * as argumentService from "../services/argument.service.js";

import {
  createArgumentSchema,
  updateArgumentSchema,
} from "../validators/argument.validator.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import { paginationSchema } from "../validators/participant.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

import { notifyDebateChanged } from "../sockets/socket.js";

export const createArgument = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const input = createArgumentSchema.parse(req.body);

  const argument = await argumentService.createArgument(
    debateId,
    req.user!.userId,
    input,
  );

  notifyDebateChanged(debateId, "arguments");

  res.status(201).json({
    success: true,
    message: "Argument submitted successfully",
    data: argument,
  });
});

export const getArguments = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const query = paginationSchema.parse(req.query);

  const result = await argumentService.getArguments(debateId, query);

  res.json({
    success: true,
    data: result,
  });
});

export const getArgumentTree = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const tree = await argumentService.getArgumentTree(debateId);

  res.json({
    success: true,
    data: tree,
  });
});

export const getArgument = asyncHandler(async (req, res) => {
  const argumentId = objectIdSchema.parse(req.params.id);

  const argument = await argumentService.getArgumentById(argumentId);

  res.json({
    success: true,
    data: argument,
  });
});

export const getReplies = asyncHandler(async (req, res) => {
  const argumentId = objectIdSchema.parse(req.params.id);

  const query = paginationSchema.parse(req.query);

  const result = await argumentService.getReplies(argumentId, query);

  res.json({
    success: true,
    data: result,
  });
});

export const updateArgument = asyncHandler(async (req, res) => {
  const argumentId = objectIdSchema.parse(req.params.id);

  const input = updateArgumentSchema.parse(req.body);

  const argument = await argumentService.updateArgument(
    argumentId,
    req.user!.userId,
    input,
  );

  notifyDebateChanged(argument.debateId, "arguments");

  res.json({
    success: true,
    message: "Argument updated successfully",
    data: argument,
  });
});

export const deleteArgument = asyncHandler(async (req, res) => {
  const argumentId = objectIdSchema.parse(req.params.id);

  const debateId = await argumentService.deleteArgument(
    argumentId,
    req.user!.userId,
  );

  notifyDebateChanged(debateId, "arguments");

  res.json({
    success: true,
    message: "Argument deleted successfully",
  });
});

export const getDebateStatistics = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const statistics = await argumentService.getDebateStatistics(debateId);

  res.json({
    success: true,
    data: statistics,
  });
});
