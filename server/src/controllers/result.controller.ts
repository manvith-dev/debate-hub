import * as resultService from "../services/result.service.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const getDebateResults = asyncHandler(async (req, res) => {
  const debateId = objectIdSchema.parse(req.params.id);

  const results = await resultService.getDebateResults(debateId);

  res.json({
    success: true,
    data: results,
  });
});
