import mongoose, { Types } from "mongoose";

import { Argument } from "../models/argument.model.js";
import { ArgumentVote } from "../models/argumentVote.model.js";
import { DebateVote } from "../models/debateVote.model.js";

import type {
  ArgumentVoteInput,
  DebateVoteInput,
} from "../validators/vote.validator.js";

import {
  requireVisibleDebate,
  requireOpenDebate,
} from "./participant.service.js";

import { getDebateStatus } from "../utils/debateLifecycle.js";

import { ApiError } from "../utils/ApiError.js";

function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

// VOTE ON AN ARGUMENT

export async function voteOnArgument(
  argumentId: string,
  userId: string,
  input: ArgumentVoteInput,
) {
  try {
    const vote = await mongoose.connection.transaction(async (session) => {
      const argument = await Argument.findById(argumentId).session(session);

      if (!argument) {
        throw new ApiError(404, "Argument not found");
      }

      await requireOpenDebate(argument.debateId.toString(), session);

      if (argument.authorId.toString() === userId) {
        throw new ApiError(403, "You cannot vote on your own argument");
      }

      // Lock the argument against editing/deletion.
      await Argument.updateOne(
        { _id: argument._id },
        { $set: { hasVotes: true } },
        {
          session,
          timestamps: false,
        },
      );

      // Insert a new vote or update the existing vote.
      const result = await ArgumentVote.findOneAndUpdate(
        {
          argumentId: argument._id,
          userId: new Types.ObjectId(userId),
        },
        {
          $set: {
            value: input.value,
          },

          $setOnInsert: {
            debateId: argument.debateId,
          },
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
          session,
        },
      );

      if (!result) {
        throw new ApiError(409, "Could not save vote");
      }

      return result;
    });

    return {
      argumentId: vote.argumentId.toString(),
      value: vote.value,
    };
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new ApiError(409, "Concurrent vote detected. Please retry.");
    }

    throw error;
  }
}

// SUBMIT DEBATE OPINION

export async function voteOnDebate(
  debateId: string,
  userId: string,
  input: DebateVoteInput,
) {
  const debate = await requireVisibleDebate(debateId);

  const status = getDebateStatus(debate);

  if (input.phase === "initial" && status !== "open") {
    throw new ApiError(
      409,
      "Initial voting is only available during the open phase",
    );
  }

  if (input.phase === "final" && status !== "voting") {
    throw new ApiError(
      409,
      "Final voting is only available during the voting phase",
    );
  }

  const filter = {
    debateId: new Types.ObjectId(debateId),
    userId: new Types.ObjectId(userId),
    phase: input.phase,
  };

  try {
    const vote = await DebateVote.create({
      ...filter,
      choice: input.choice,
    });

    return {
      phase: vote.phase,
      choice: vote.choice,
    };
  } catch (error) {
    if (!isDuplicateKey(error)) {
      throw error;
    }

    const existingVote = await DebateVote.findOne(filter);

    // Repeating the same request is harmless.
    if (existingVote?.choice === input.choice) {
      return {
        phase: existingVote.phase,
        choice: existingVote.choice,
      };
    }

    throw new ApiError(
      409,
      `You have already submitted your ${input.phase} opinion`,
    );
  }
}

// ARGUMENT VOTE COUNTS

export interface ArgumentVoteCount {
  argumentId: string;
  helpful: number;
  unhelpful: number;
  total: number;
  score: number;
}

export async function getArgumentVoteCounts(
  debateId: string,
): Promise<ArgumentVoteCount[]> {
  const votes = await ArgumentVote.aggregate<{
    _id: Types.ObjectId;
    helpful: number;
    unhelpful: number;
  }>([
    {
      $match: {
        debateId: new Types.ObjectId(debateId),
      },
    },

    {
      $group: {
        _id: "$argumentId",

        helpful: {
          $sum: {
            $cond: [{ $eq: ["$value", "helpful"] }, 1, 0],
          },
        },

        unhelpful: {
          $sum: {
            $cond: [{ $eq: ["$value", "unhelpful"] }, 1, 0],
          },
        },
      },
    },
  ]);

  return votes.map((vote) => ({
    argumentId: vote._id.toString(),
    helpful: vote.helpful,
    unhelpful: vote.unhelpful,
    total: vote.helpful + vote.unhelpful,
    score: vote.helpful - vote.unhelpful,
  }));
}

// PUBLIC ARGUMENT VOTE SUMMARY

export async function getArgumentVotes(debateId: string) {
  await requireVisibleDebate(debateId);

  return getArgumentVoteCounts(debateId);
}

// GET CURRENT USER'S VOTES

export async function getMyVotes(debateId: string, userId: string) {
  await requireVisibleDebate(debateId);

  const [argumentVotes, debateVotes] = await Promise.all([
    ArgumentVote.find({
      debateId,
      userId,
    })
      .select("argumentId value")
      .lean(),

    DebateVote.find({
      debateId,
      userId,
    })
      .select("phase choice")
      .lean(),
  ]);

  return {
    initial:
      debateVotes.find((vote) => vote.phase === "initial")?.choice ?? null,

    final: debateVotes.find((vote) => vote.phase === "final")?.choice ?? null,

    argumentVotes: argumentVotes.map((vote) => ({
      argumentId: vote.argumentId.toString(),
      value: vote.value,
    })),
  };
}
