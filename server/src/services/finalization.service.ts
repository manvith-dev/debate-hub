import mongoose from "mongoose";

import { Debate } from "../models/debate.model.js";
import { Argument } from "../models/argument.model.js";

import { PointTransaction } from "../models/pointTransaction.model.js";

import type { IPointTransaction } from "../models/pointTransaction.model.js";

import {
  notifyDebateChanged,
  notifyReputationChanged,
} from "../sockets/socket.js";

import {
  getArgumentVoteCounts,
  selectBestArgumentVote,
} from "./vote.service.js";

import {
  REPUTATION,
  calculateArgumentPoints,
  qualifiesForDailyBonus,
} from "../utils/reputation.js";

export async function finalizeDebate(debateId: string): Promise<boolean> {
  const finalized = await mongoose.connection.transaction(async (session) => {
    const now = new Date();

    // Claim the debate for finalization.
    const debate = await Debate.findOneAndUpdate(
      {
        _id: debateId,
        endsAt: { $lte: now },
        finalizedAt: null,
      },
      {
        $set: {
          finalizedAt: now,
        },
      },
      {
        session,
        returnDocument: "after",
        timestamps: false,
      },
    );

    // Already finalized, nonexistent or still active.
    if (!debate) {
      return false;
    }

    const voteCounts = await getArgumentVoteCounts(debateId, session);

    const argumentsList = await Argument.find({
      debateId: debate._id,

      _id: {
        $in: voteCounts.map((vote) => vote.argumentId),
      },
    })
      .select("_id authorId")
      .session(session);

    const argumentMap = new Map(
      argumentsList.map((argument) => [argument._id.toString(), argument]),
    );

    const transactions: IPointTransaction[] = [];

    const dailyParticipants = new Map<string, mongoose.Types.ObjectId>();

    const commonFields = {
      debateId: debate._id,
      dailyDate: debate.dailyDate ?? null,
      earnedAt: debate.endsAt,
      awardedAt: now,
    };

    // 1. Argument quality reputation.
    for (const vote of voteCounts) {
      const argument = argumentMap.get(vote.argumentId);

      if (!argument) {
        throw new Error(`Missing voted argument: ${vote.argumentId}`);
      }

      const points = calculateArgumentPoints(vote.helpful, vote.unhelpful);

      if (points > 0) {
        transactions.push({
          ...commonFields,

          userId: argument.authorId,
          argumentId: argument._id,

          reason: "argument_quality",
          points,
        });
      }

      // Collect qualifying Daily Debate contributors.
      if (
        debate.type === "daily" &&
        qualifiesForDailyBonus(vote.helpful, vote.unhelpful)
      ) {
        dailyParticipants.set(argument.authorId.toString(), argument.authorId);
      }
    }

    // 2. Best argument bonus.
    const bestVote = selectBestArgumentVote(voteCounts);

    if (bestVote) {
      const bestArgument = argumentMap.get(bestVote.argumentId);

      if (!bestArgument) {
        throw new Error("Best argument not found");
      }

      transactions.push({
        ...commonFields,

        userId: bestArgument.authorId,
        argumentId: bestArgument._id,

        reason: "best_argument",
        points: REPUTATION.BEST_ARGUMENT,
      });
    }

    // 3. Daily participation bonus.
    for (const userId of dailyParticipants.values()) {
      transactions.push({
        ...commonFields,

        userId,
        argumentId: null,

        reason: "daily_participation",
        points: REPUTATION.DAILY_PARTICIPATION,
      });
    }

    // 4. Save all rewards atomically.
    if (transactions.length > 0) {
      await PointTransaction.insertMany(transactions, { session });
    }

    return true;
  });
  if (finalized) {
    notifyDebateChanged(debateId, "results");

    notifyReputationChanged(debateId);
  }

  return finalized;
}

export async function finalizePendingDebates(limit = 20) {
  const debates = await Debate.find({
    endsAt: { $lte: new Date() },
    finalizedAt: null,
  })
    .select("_id")
    .sort("endsAt _id")
    .limit(limit)
    .lean();

  let finalized = 0;

  for (const debate of debates) {
    try {
      const success = await finalizeDebate(debate._id.toString());

      if (success) {
        finalized++;
      }
    } catch (error) {
      console.error(`Could not finalize debate ${debate._id}:`, error);
    }
  }

  return finalized;
}
