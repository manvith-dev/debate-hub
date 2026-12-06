import { z } from "zod";

import { objectIdSchema } from "./debate.validator.js";

const sourceSchema = z
  .string()
  .trim()
  .max(2048)
  .url()
  .regex(/^https?:\/\//i, "Source must be an HTTP or HTTPS URL");

const argumentContentSchema = z.object({
  title: z.string().trim().min(5).max(150),

  content: z.string().trim().min(20).max(5000),

  sources: z.array(sourceSchema).max(5),
});

export const createArgumentSchema = argumentContentSchema
  .extend({
    sources: argumentContentSchema.shape.sources.default([]),

    parentId: objectIdSchema.nullable().default(null),

    relation: z.enum(["support", "challenge"]).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.parentId && !data.relation) {
      ctx.addIssue({
        code: "custom",
        path: ["relation"],
        message: "Replies must specify a relationship",
      });
    }

    if (!data.parentId && data.relation) {
      ctx.addIssue({
        code: "custom",
        path: ["relation"],
        message: "Top-level argument relationship is determined automatically",
      });
    }
  });

export const updateArgumentSchema = argumentContentSchema
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );

export type CreateArgumentInput = z.infer<typeof createArgumentSchema>;

export type UpdateArgumentInput = z.infer<typeof updateArgumentSchema>;
