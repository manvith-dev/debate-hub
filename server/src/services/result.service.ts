import { Types } from "mongoose";

import { Argument } from "../models/argument.model.js";
import { DebateVote } from "../models/debateVote.model.js";

import type { Opinion } from "../models/debateVote.model.js";

import { requireVisibleDebate, getPublicUsers } from "./participant.service.js";

import { getArgumentVoteCounts } from "./vote.service.js";

import { getDebateStatus } from "../utils/debateLifecycle.js";

import { calculateDebateResults } from "../utils/debateResults.js";

import type { OpinionPair } from "../utils/debateResults.js";

import { ApiError } from "../utils/ApiError.js";

const MIN_HELPFUL_VOTES = 2;

// GROUP INITIAL AND FINAL OPINIONS

async function getOpinionPairs(debateId: string): Promise<OpinionPair[]> {
  const rows = await DebateVote.aggregate<{
    _id: {
      initial: Opinion | null;
      final: Opinion | null;
    };
    count: number;
  }>([
    {
      $match: {
        debateId: new Types.ObjectId(debateId),
      },
    },

    // Combine both votes from each user.
    {
      $group: {
        _id: "$userId",

        initial: {
          $max: {
            $cond: [{ $eq: ["$phase", "initial"] }, "$choice", null],
          },
        },

        final: {
          $max: {
            $cond: [{ $eq: ["$phase", "final"] }, "$choice", null],
          },
        },
      },
    },

    // Count identical opinion transitions.
    {
      $group: {
        _id: {
          initial: "$initial",
          final: "$final",
        },

        count: { $sum: 1 },
      },
    },
  ]);

  return rows.map((row) => ({
    initial: row._id.initial,
    final: row._id.final,
    count: row.count,
  }));
}

// GET BEST ARGUMENT

async function getBestArgument(debateId: string) {
  const votes = await getArgumentVoteCounts(debateId);

  const ranked = votes
    .filter((vote) => vote.helpful >= MIN_HELPFUL_VOTES && vote.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.helpful - a.helpful ||
        a.argumentId.localeCompare(b.argumentId),
    );

  const best = ranked[0];

  if (!best) {
    return null;
  }

  const argument = await Argument.findOne({
    _id: best.argumentId,
    debateId,
  });

  if (!argument) {
    return null;
  }

  const authors = await getPublicUsers([argument.authorId]);

  return {
    ...best,

    title: argument.title,

    stance: argument.stance,

    authorId: argument.authorId.toString(),

    author: authors.get(argument.authorId.toString()) ?? null,
  };
}

// GET COMPLETE DEBATE RESULTS

export async function getDebateResults(debateId: string) {
  const debate = await requireVisibleDebate(debateId);

  if (getDebateStatus(debate) !== "completed") {
    throw new ApiError(409, "Debate results are available after voting closes");
  }

  const [pairs, bestArgument] = await Promise.all([
    getOpinionPairs(debateId),
    getBestArgument(debateId),
  ]);

  const results = calculateDebateResults(pairs);

  return {
    debateId: debate._id.toString(),

    title: debate.title,

    endedAt: debate.endsAt,

    ...results,

    bestArgument,
  };
}
