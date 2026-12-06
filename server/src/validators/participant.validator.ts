import { z } from "zod";

export const joinDebateSchema = z
  .object({
    stance: z.enum(["for", "against"]),
  })
  .strict();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type JoinDebateInput = z.infer<typeof joinDebateSchema>;

export type PaginationInput = z.infer<typeof paginationSchema>;
