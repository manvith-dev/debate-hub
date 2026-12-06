import { z } from "zod";

import { paginationSchema } from "./participant.validator.js";

export const leaderboardSchema = paginationSchema.extend({
  period: z.enum(["weekly", "monthly", "all"]).default("all"),
});

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(20)
  .regex(/^[a-z0-9_]+$/);

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(50).optional(),

    avatar: z
      .string()
      .trim()
      .max(2048)
      .url()
      .regex(/^https?:\/\//i, "Avatar must be an HTTP or HTTPS URL")
      .nullable()
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );

export type LeaderboardInput = z.infer<typeof leaderboardSchema>;

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
