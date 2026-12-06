import { Schema, model, Types } from "mongoose";

export type PointReason =
  | "argument_quality"
  | "best_argument"
  | "daily_participation";

export interface IPointTransaction {
  userId: Types.ObjectId;
  debateId: Types.ObjectId;
  argumentId: Types.ObjectId | null;

  reason: PointReason;
  points: number;

  dailyDate: string | null;

  earnedAt: Date;
  awardedAt: Date;
}

const pointTransactionSchema = new Schema<IPointTransaction>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  debateId: {
    type: Schema.Types.ObjectId,
    ref: "Debate",
    required: true,
  },

  argumentId: {
    type: Schema.Types.ObjectId,
    ref: "Argument",
    default: null,
  },

  reason: {
    type: String,
    enum: ["argument_quality", "best_argument", "daily_participation"],
    required: true,
  },

  points: {
    type: Number,
    required: true,
    min: 1,
  },

  dailyDate: {
    type: String,
    default: null,
  },

  earnedAt: {
    type: Date,
    required: true,
  },

  awardedAt: {
    type: Date,
    default: Date.now,
  },
});

pointTransactionSchema.index(
  {
    debateId: 1,
    userId: 1,
    reason: 1,
    argumentId: 1,
  },
  {
    unique: true,
  },
);

pointTransactionSchema.index({
  userId: 1,
  earnedAt: -1,
});

pointTransactionSchema.index({
  earnedAt: -1,
});

export const PointTransaction = model<IPointTransaction>(
  "PointTransaction",
  pointTransactionSchema,
);
