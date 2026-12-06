import { Types } from "mongoose";

import { User } from "../models/user.model.js";

import { PointTransaction } from "../models/pointTransaction.model.js";

import type { PointReason } from "../models/pointTransaction.model.js";

import type { LeaderboardInput } from "../validators/reputation.validator.js";

import type { PaginationInput } from "../validators/participant.validator.js";

import { calculateStreak } from "../utils/reputation.js";

import { getISTDate } from "../utils/debateLifecycle.js";

// GET USER REPUTATION SUMMARY

export async function getReputationSummary(userId: string) {
  const rows = await PointTransaction.aggregate<{
    _id: PointReason;
    points: number;
    count: number;
  }>([
    {
      $match: {
        userId: new Types.ObjectId(userId),
      },
    },

    {
      $group: {
        _id: "$reason",
        points: { $sum: "$points" },
        count: { $sum: 1 },
      },
    },
  ]);

  const breakdown: Record<PointReason, number> = {
    argument_quality: 0,
    best_argument: 0,
    daily_participation: 0,
  };

  let total = 0;
  let bestArguments = 0;

  for (const row of rows) {
    breakdown[row._id] = row.points;

    total += row.points;

    if (row._id === "best_argument") {
      bestArguments = row.count;
    }
  }

  return {
    total,
    breakdown,
    bestArguments,
  };
}

// GET USER POINT TRANSACTION HISTORY

export async function getPointHistory(userId: string, query: PaginationInput) {
  const filter = { userId };

  const [transactions, total] = await Promise.all([
    PointTransaction.find(filter)
      .select("-__v")
      .sort("-earnedAt -_id")
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),

    PointTransaction.countDocuments(filter),
  ]);

  return {
    transactions,

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// GET DAILY DEBATE STREAK

export async function getDailyStreak(userId: string) {
  const dates = await PointTransaction.distinct("dailyDate", {
    userId,
    reason: "daily_participation",
    dailyDate: { $ne: null },
  });

  const validDates = dates.filter(
    (date): date is string => typeof date === "string",
  );

  return calculateStreak(validDates, getISTDate());
}

// GET LEADERBOARD

interface LeaderboardEntry {
  points: number;

  user: {
    _id: Types.ObjectId;
    name: string;
    username: string;
    avatar: string | null;
  };
}

export async function getLeaderboard(query: LeaderboardInput) {
  const DAY = 24 * 60 * 60 * 1000;

  const days =
    query.period === "weekly" ? 7 : query.period === "monthly" ? 30 : null;

  const match =
    days === null
      ? {}
      : {
          earnedAt: {
            $gte: new Date(Date.now() - days * DAY),
          },
        };

  const skip = (query.page - 1) * query.limit;

  const [result] = await PointTransaction.aggregate<{
    entries: LeaderboardEntry[];
    metadata: { total: number }[];
  }>([
    {
      $match: match,
    },

    // Calculate total reputation for each user.
    {
      $group: {
        _id: "$userId",
        points: { $sum: "$points" },
      },
    },

    // Retrieve user information.
    {
      $lookup: {
        from: User.collection.name,
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },

    {
      $unwind: "$user",
    },

    {
      $sort: {
        points: -1,
        _id: 1,
      },
    },

    // Return pagination and count together.
    {
      $facet: {
        entries: [
          { $skip: skip },

          { $limit: query.limit },

          {
            $project: {
              _id: 0,
              points: 1,

              user: {
                _id: "$user._id",
                name: "$user.name",
                username: "$user.username",
                avatar: {
                  $ifNull: ["$user.avatar", null],
                },
              },
            },
          },
        ],

        metadata: [{ $count: "total" }],
      },
    },
  ]);

  const total = result?.metadata[0]?.total ?? 0;

  return {
    period: query.period,

    leaderboard: (result?.entries ?? []).map((entry, index) => ({
      rank: skip + index + 1,

      points: entry.points,

      user: {
        ...entry.user,
        _id: entry.user._id.toString(),
      },
    })),

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}
