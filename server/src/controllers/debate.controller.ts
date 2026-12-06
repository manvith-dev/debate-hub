import type { Request, Response, RequestHandler } from "express";

import * as debateService from "../services/debate.service.js";

import {
  createDebateSchema,
  updateDebateSchema,
  listDebatesSchema,
  objectIdSchema,
} from "../validators/debate.validator.js";

// Reusable async error wrapper.
function handle(
  handler: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void handler(req, res).catch(next);
  };
}

export const createDebate = handle(async (req, res) => {
  const input = createDebateSchema.parse(req.body);

  const debate = await debateService.createDebate(req.user!.userId, input);

  res.status(201).json({
    success: true,
    message: "Debate created successfully",
    data: debate,
  });
});

export const getDebates = handle(async (req, res) => {
  const query = listDebatesSchema.parse(req.query);

  const result = await debateService.listDebates(query);

  res.json({
    success: true,
    data: result,
  });
});

export const getDebate = handle(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const debate = await debateService.getDebateById(debateId);

  res.json({
    success: true,
    data: debate,
  });
});

export const updateDebate = handle(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const input = updateDebateSchema.parse(req.body);

  const debate = await debateService.updateDebate(
    debateId,
    req.user!.userId,
    input,
  );

  res.json({
    success: true,
    message: "Debate updated successfully",
    data: debate,
  });
});

export const deleteDebate = handle(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  await debateService.deleteDebate(debateId, req.user!.userId);

  res.json({
    success: true,
    message: "Debate deleted successfully",
  });
});

export const getDailyDebate = handle(async (_req, res) => {
  const debate = await debateService.getDailyDebate();

  res.json({
    success: true,
    data: debate,
  });
});

export const getDailyDebateHistory = handle(async (req, res) => {
  const query = listDebatesSchema.parse(req.query);

  const result = await debateService.getDailyDebateHistory(query);

  res.json({
    success: true,
    data: result,
  });
});
