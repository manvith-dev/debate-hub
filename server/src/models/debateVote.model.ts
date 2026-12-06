import { Schema, model, Types } from "mongoose";

export type VotePhase = "initial" | "final";

export type Opinion = "for" | "against" | "undecided";

export interface IDebateVote {
  debateId: Types.ObjectId;
  userId: Types.ObjectId;

  phase: VotePhase;
  choice: Opinion;

  createdAt: Date;
  updatedAt: Date;
}

const debateVoteSchema = new Schema<IDebateVote>(
  {
    debateId: {
      type: Schema.Types.ObjectId,
      ref: "Debate",
      required: true,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    phase: {
      type: String,
      enum: ["initial", "final"],
      required: true,
    },

    choice: {
      type: String,
      enum: ["for", "against", "undecided"],
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

debateVoteSchema.index(
  {
    debateId: 1,
    userId: 1,
    phase: 1,
  },
  {
    unique: true,
  },
);

debateVoteSchema.index({
  debateId: 1,
  phase: 1,
  choice: 1,
});

export const DebateVote = model<IDebateVote>("DebateVote", debateVoteSchema);
