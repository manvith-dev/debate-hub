import { Schema, model, Types } from "mongoose";

export const REPORT_REASONS = [
  "harassment",
  "hate_speech",
  "spam",
  "misinformation",
  "off_topic",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export type ReportStatus = "pending" | "reviewed" | "dismissed";

export interface IReport {
  argumentId: Types.ObjectId;
  debateId: Types.ObjectId;
  reporterId: Types.ObjectId;

  reason: ReportReason;
  description: string;

  argumentSnapshot: {
    title: string;
    content: string;
  };

  status: ReportStatus;

  reviewedBy: Types.ObjectId | null;
  reviewedAt: Date | null;
  reviewNote: string;

  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    argumentId: {
      type: Schema.Types.ObjectId,
      ref: "Argument",
      required: true,
    },

    debateId: {
      type: Schema.Types.ObjectId,
      ref: "Debate",
      required: true,
    },

    reporterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reason: {
      type: String,
      enum: REPORT_REASONS,
      required: true,
    },

    description: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    argumentSnapshot: {
      title: {
        type: String,
        required: true,
      },

      content: {
        type: String,
        required: true,
      },
    },

    status: {
      type: String,
      enum: ["pending", "reviewed", "dismissed"],
      default: "pending",
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewNote: {
      type: String,
      default: "",
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
  },
);

reportSchema.index(
  {
    argumentId: 1,
    reporterId: 1,
  },
  {
    unique: true,
  },
);

reportSchema.index({
  status: 1,
  createdAt: 1,
});

export const Report = model<IReport>("Report", reportSchema);
