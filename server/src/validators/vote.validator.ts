import { z } from "zod";

export const argumentVoteSchema = z
  .object({
    value: z.enum(["helpful", "unhelpful"]),
  })
  .strict();

export const debateVoteSchema = z
  .object({
    phase: z.enum(["initial", "final"]),

    choice: z.enum(["for", "against", "undecided"]),
  })
  .strict();

export type ArgumentVoteInput = z.infer<typeof argumentVoteSchema>;

export type DebateVoteInput = z.infer<typeof debateVoteSchema>;
