import { Schema, model, Types } from "mongoose";

export const DEBATE_CATEGORIES = [
  "technology",
  "education",
  "society",
  "politics",
  "environment",
  "ethics",
  "economics",
  "science",
  "other",
] as const;

export type DebateCategory = (typeof DEBATE_CATEGORIES)[number];

export type DebateType = "community" | "daily";

export type DebateStatus = "scheduled" | "open" | "voting" | "completed";

export interface IDebate {
  title: string;
  description: string;
  category: DebateCategory;
  type: DebateType;
  creatorId: Types.ObjectId | null;
  rules: string[];

  startsAt: Date;
  votingStartsAt: Date;
  endsAt: Date;

  finalizedAt: Date | null;
  voteRevision: number;

  dailyDate?: string;

  createdAt: Date;
  updatedAt: Date;
}

const debateSchema = new Schema<IDebate>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 2000,
    },

    category: {
      type: String,
      enum: [...DEBATE_CATEGORIES],
      required: true,
    },

    type: {
      type: String,
      enum: ["community", "daily"],
      default: "community",
      required: true,
    },

    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    rules: {
      type: [String],
      default: [],
    },

    finalizedAt: {
      type: Date,
      default: null,
    },

    voteRevision: {
      type: Number,
      default: 0,
    },

    startsAt: {
      type: Date,
      required: true,
    },

    votingStartsAt: {
      type: Date,
      required: true,
    },

    endsAt: {
      type: Date,
      required: true,
    },

    dailyDate: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

debateSchema.index({ creatorId: 1 });

debateSchema.index({ category: 1, createdAt: -1 });

debateSchema.index({ type: 1, startsAt: -1 });

debateSchema.index({ endsAt: 1 });

debateSchema.index({
  finalizedAt: 1,
  endsAt: 1,
});

debateSchema.index(
  { dailyDate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: "daily",
    },
  },
);

export const Debate = model<IDebate>("Debate", debateSchema);
