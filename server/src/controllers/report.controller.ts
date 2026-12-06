import * as reportService from "../services/report.service.js";

import {
  createReportSchema,
  listReportsSchema,
  reviewReportSchema,
} from "../validators/report.validator.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const createReport = asyncHandler(async (req, res) => {
  const argumentId = objectIdSchema.parse(req.params.id);

  const input = createReportSchema.parse(req.body);

  const report = await reportService.createReport(
    argumentId,
    req.user!.userId,
    input,
  );

  res.status(201).json({
    success: true,
    message: "Report submitted successfully",
    data: report,
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const query = listReportsSchema.parse(req.query);

  const reports = await reportService.getReports(req.user!.userId, query);

  res.json({
    success: true,
    data: reports,
  });
});

export const reviewReport = asyncHandler(async (req, res) => {
  const reportId = objectIdSchema.parse(req.params.id);

  const input = reviewReportSchema.parse(req.body);

  const report = await reportService.reviewReport(
    reportId,
    req.user!.userId,
    input,
  );

  res.json({
    success: true,
    message: "Report reviewed successfully",
    data: report,
  });
});
