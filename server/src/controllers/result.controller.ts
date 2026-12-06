import * as resultService from "../services/result.service.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import { finalizeDebate } from "../services/finalization.service.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const getDebateResults = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  await finalizeDebate(debateId);

  const results = await resultService.getDebateResults(debateId);

  res.json({
    success: true,
    data: results,
  });
});
