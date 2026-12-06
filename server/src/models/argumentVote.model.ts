import { Schema, model, Types } from "mongoose";

export type ArgumentVoteValue = "helpful" | "unhelpful";

export interface IArgumentVote {
  debateId: Types.ObjectId;
  argumentId: Types.ObjectId;
  userId: Types.ObjectId;
  value: ArgumentVoteValue;

  createdAt: Date;
  updatedAt: Date;
}

const argumentVoteSchema = new Schema<IArgumentVote>(
  {
    debateId: {
      type: Schema.Types.ObjectId,
      ref: "Debate",
      required: true,
    },

    argumentId: {
      type: Schema.Types.ObjectId,
      ref: "Argument",
      required: true,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    value: {
      type: String,
      enum: ["helpful", "unhelpful"],
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

argumentVoteSchema.index({ argumentId: 1, userId: 1 }, { unique: true });

argumentVoteSchema.index({
  debateId: 1,
  argumentId: 1,
});

argumentVoteSchema.index({
  debateId: 1,
  userId: 1,
});

export const ArgumentVote = model<IArgumentVote>(
  "ArgumentVote",
  argumentVoteSchema,
);
