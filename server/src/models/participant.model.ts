import { Schema, model, Types } from "mongoose";

export type DebateStance = "for" | "against";

export interface IParticipant {
  debateId: Types.ObjectId;
  userId: Types.ObjectId;
  stance: DebateStance;
  hasContributed: boolean;
  joinedAt: Date;
}

const participantSchema = new Schema<IParticipant>({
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

  stance: {
    type: String,
    enum: ["for", "against"],
    required: true,
  },

  hasContributed: {
    type: Boolean,
    default: false,
  },

  joinedAt: {
    type: Date,
    default: Date.now,
  },
});

participantSchema.index({ debateId: 1, userId: 1 }, { unique: true });

participantSchema.index({
  debateId: 1,
  stance: 1,
});

participantSchema.index({ userId: 1 });

export const Participant = model<IParticipant>(
  "Participant",
  participantSchema,
);
