import { z } from "zod";

import { REPORT_REASONS } from "../models/report.model.js";

import { paginationSchema } from "./participant.validator.js";

export const createReportSchema = z
  .object({
    reason: z.enum(REPORT_REASONS),

    description: z.string().trim().max(1000).default(""),
  })
  .strict();

export const listReportsSchema = paginationSchema.extend({
  status: z.enum(["pending", "reviewed", "dismissed"]).default("pending"),
});

export const reviewReportSchema = z
  .object({
    status: z.enum(["reviewed", "dismissed"]),

    note: z.string().trim().min(1).max(1000),
  })
  .strict();

export type CreateReportInput = z.infer<typeof createReportSchema>;

export type ListReportsInput = z.infer<typeof listReportsSchema>;

export type ReviewReportInput = z.infer<typeof reviewReportSchema>;
