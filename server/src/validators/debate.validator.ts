import { z } from "zod";

import { DEBATE_CATEGORIES } from "../models/debate.model.js";

const dateSchema = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value));

const metadataSchema = z.object({
  title: z.string().trim().min(10).max(150),

  description: z.string().trim().min(20).max(2000),

  category: z.enum(DEBATE_CATEGORIES),

  rules: z.array(z.string().trim().min(1).max(300)).max(10),
});

export const createDebateSchema = metadataSchema
  .extend({
    rules: metadataSchema.shape.rules.default([]),

    startsAt: dateSchema.optional(),

    votingStartsAt: dateSchema,

    endsAt: dateSchema,
  })
  .strict();

export const updateDebateSchema = metadataSchema
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );

export const listDebatesSchema = z.object({
  search: z.string().trim().max(150).optional(),

  category: z.enum(DEBATE_CATEGORIES).optional(),

  type: z.enum(["community", "daily"]).optional(),

  status: z.enum(["scheduled", "open", "voting", "completed"]).optional(),

  sort: z.enum(["newest", "endingSoon"]).default("newest"),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid resource ID");

export type CreateDebateInput = z.infer<typeof createDebateSchema>;

export type UpdateDebateInput = z.infer<typeof updateDebateSchema>;

export type ListDebatesInput = z.infer<typeof listDebatesSchema>;
