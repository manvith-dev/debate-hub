import mongoose, { Types } from "mongoose";

import { Argument } from "../models/argument.model.js";
import { ArgumentVote } from "../models/argumentVote.model.js";
import { DebateVote } from "../models/debateVote.model.js";

import type { ClientSession } from "mongoose";

import { Debate } from "../models/debate.model.js";

import { notifyDebateChanged } from "../sockets/socket.js";

import type {
  ArgumentVoteInput,
  DebateVoteInput,
} from "../validators/vote.validator.js";

import { requireVisibleDebate } from "./participant.service.js";

import { ApiError } from "../utils/ApiError.js";

function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function lockDebateForVote(
  debateId: string,
  phase: "open" | "voting",
  session: ClientSession,
) {
  await requireVisibleDebate(debateId, session);

  const now = new Date();

  const timeFilter =
    phase === "open"
      ? {
          startsAt: { $lte: now },
          votingStartsAt: { $gt: now },
        }
      : {
          votingStartsAt: { $lte: now },
          endsAt: { $gt: now },
        };

  const result = await Debate.updateOne(
    {
      _id: debateId,
      finalizedAt: null,
      ...timeFilter,
    },
    {
      $inc: { voteRevision: 1 },
    },
    {
      session,
      timestamps: false,
    },
  );

  if (result.matchedCount !== 1) {
    throw new ApiError(
      409,
      `Voting is not available outside the ${phase} phase`,
    );
  }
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

      await lockDebateForVote(argument.debateId.toString(), "open", session);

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

    notifyDebateChanged(vote.debateId.toString(), "argument-votes");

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
  return mongoose.connection.transaction(async (session) => {
    await lockDebateForVote(
      debateId,
      input.phase === "initial" ? "open" : "voting",
      session,
    );

    const filter = {
      debateId: new Types.ObjectId(debateId),
      userId: new Types.ObjectId(userId),
      phase: input.phase,
    };

    const existingVote = await DebateVote.findOne(filter).session(session);

    if (existingVote) {
      if (existingVote.choice === input.choice) {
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

    const [vote] = await DebateVote.create(
      [
        {
          ...filter,
          choice: input.choice,
        },
      ],
      { session },
    );

    return {
      phase: vote!.phase,
      choice: vote!.choice,
    };
  });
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
  session?: ClientSession,
): Promise<ArgumentVoteCount[]> {
  const aggregation = ArgumentVote.aggregate<{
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

  if (session) {
    aggregation.session(session);
  }

  const votes = await aggregation;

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

export function selectBestArgumentVote(
  votes: ArgumentVoteCount[],
): ArgumentVoteCount | null {
  const ranked = votes
    .filter((vote) => vote.helpful >= 2 && vote.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.helpful - a.helpful ||
        a.argumentId.localeCompare(b.argumentId),
    );

  return ranked[0] ?? null;
}
