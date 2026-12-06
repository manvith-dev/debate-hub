import { Schema, model, Types } from "mongoose";

import type { DebateStance } from "./participant.model.js";

export type ArgumentRelation = "support" | "challenge";

export interface IArgument {
  debateId: Types.ObjectId;
  authorId: Types.ObjectId;
  parentId: Types.ObjectId | null;

  stance: DebateStance;
  relation: ArgumentRelation;

  title: string;
  content: string;
  sources: string[];

  hasVotes: boolean;

  depth: number;
  replyCount: number;

  createdAt: Date;
  updatedAt: Date;
}

const argumentSchema = new Schema<IArgument>(
  {
    debateId: {
      type: Schema.Types.ObjectId,
      ref: "Debate",
      required: true,
    },

    authorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Argument",
      default: null,
    },

    stance: {
      type: String,
      enum: ["for", "against"],
      required: true,
    },

    relation: {
      type: String,
      enum: ["support", "challenge"],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 150,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 5000,
    },

    sources: {
      type: [String],
      default: [],
    },

    hasVotes: {
      type: Boolean,
      default: false,
    },

    depth: {
      type: Number,
      default: 0,
      min: 0,
      max: 12,
    },

    replyCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

argumentSchema.index({
  debateId: 1,
  parentId: 1,
  createdAt: 1,
});

argumentSchema.index({
  debateId: 1,
  createdAt: 1,
  _id: 1,
});

argumentSchema.index({
  authorId: 1,
  createdAt: -1,
});

export const Argument = model<IArgument>("Argument", argumentSchema);
