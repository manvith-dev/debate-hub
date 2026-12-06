import { Types } from "mongoose";
import type { ClientSession } from "mongoose";

import { Debate } from "../models/debate.model.js";
import { Participant } from "../models/participant.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { getDebateStatus } from "../utils/debateLifecycle.js";

import type {
  JoinDebateInput,
  PaginationInput,
} from "../validators/participant.validator.js";

// Shared helper for participation and argument services.
export async function requireVisibleDebate(
  debateId: string,
  session?: ClientSession,
) {
  const debate = await Debate.findById(debateId).session(session ?? null);

  if (
    !debate ||
    (debate.type === "daily" && getDebateStatus(debate) === "scheduled")
  ) {
    throw new ApiError(404, "Debate not found");
  }

  return debate;
}

export async function requireOpenDebate(
  debateId: string,
  session?: ClientSession,
) {
  const debate = await requireVisibleDebate(debateId, session);

  if (getDebateStatus(debate) !== "open") {
    throw new ApiError(409, "Debate is not open for participation");
  }

  return debate;
}

// Retrieve only publicly visible user information.
export async function getPublicUsers(ids: Types.ObjectId[]) {
  const users = await User.find({
    _id: { $in: ids },
  })
    .select("_id name username avatar")
    .lean();

  return new Map(
    users.map((user) => [
      user._id.toString(),
      {
        _id: user._id.toString(),
        name: user.name,
        username: user.username,
        avatar: user.avatar ?? null,
      },
    ]),
  );
}

// JOIN DEBATE

export async function joinDebate(
  debateId: string,
  userId: string,
  input: JoinDebateInput,
) {
  await requireOpenDebate(debateId);

  const filter = { debateId, userId };

  const participant = await Participant.findOneAndUpdate(
    filter,
    {
      $setOnInsert: {
        debateId: new Types.ObjectId(debateId),
        userId: new Types.ObjectId(userId),
        stance: input.stance,
        hasContributed: false,
        joinedAt: new Date(),
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    },
  ).catch(async (error: unknown) => {
    // Handle simultaneous requests to join.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return Participant.findOne(filter);
    }

    throw error;
  });

  if (!participant) {
    throw new ApiError(409, "Could not join debate. Please retry.");
  }

  if (participant.stance !== input.stance) {
    throw new ApiError(
      409,
      participant.hasContributed
        ? "You cannot change sides after contributing"
        : "Leave the debate before changing sides",
    );
  }

  return participant;
}

// LEAVE DEBATE

export async function leaveDebate(debateId: string, userId: string) {
  await requireOpenDebate(debateId);

  const result = await Participant.deleteOne({
    debateId,
    userId,
    hasContributed: false,
  });

  if (result.deletedCount === 0) {
    const participant = await Participant.findOne({
      debateId,
      userId,
    });

    if (!participant) {
      throw new ApiError(404, "You have not joined this debate");
    }

    throw new ApiError(409, "You cannot leave after submitting arguments");
  }
}

// GET CURRENT USER'S PARTICIPATION

export async function getParticipation(debateId: string, userId: string) {
  await requireVisibleDebate(debateId);

  return Participant.findOne({
    debateId,
    userId,
  }).select("-__v");
}

// GET PARTICIPANTS

export async function getParticipants(
  debateId: string,
  query: PaginationInput,
) {
  await requireVisibleDebate(debateId);

  const filter = { debateId };

  const [participants, total] = await Promise.all([
    Participant.find(filter)
      .select("-__v")
      .sort("joinedAt _id")
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),

    Participant.countDocuments(filter),
  ]);

  const users = await getPublicUsers(participants.map((p) => p.userId));

  return {
    participants: participants.map((p) => ({
      ...p,
      user: users.get(p.userId.toString()) ?? null,
    })),

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}
