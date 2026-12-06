import { User } from "../models/user.model.js";
import { Debate } from "../models/debate.model.js";
import { Argument } from "../models/argument.model.js";
import { Participant } from "../models/participant.model.js";

import { getReputationSummary, getDailyStreak } from "./reputation.service.js";

import { getDebateStatus } from "../utils/debateLifecycle.js";

import type { UpdateProfileInput } from "../validators/reputation.validator.js";

import { ApiError } from "../utils/ApiError.js";

// GET PROFILE BY USER ID

export async function getProfileById(userId: string) {
  const user = await User.findById(userId)
    .select("_id name username avatar createdAt")
    .lean();

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const [
    reputation,
    streak,
    debatesJoined,
    argumentsSubmitted,
    recentParticipation,
  ] = await Promise.all([
    getReputationSummary(userId),

    getDailyStreak(userId),

    Participant.countDocuments({ userId }),

    Argument.countDocuments({
      authorId: userId,
    }),

    Participant.find({ userId }).sort("-joinedAt -_id").limit(10).lean(),
  ]);

  const debates = await Debate.find({
    _id: {
      $in: recentParticipation.map((participant) => participant.debateId),
    },
  })
    .select("_id title category type startsAt votingStartsAt endsAt")
    .lean();

  const debateMap = new Map(
    debates.map((debate) => [debate._id.toString(), debate]),
  );

  const recentDebates = recentParticipation.flatMap((participant) => {
    const debate = debateMap.get(participant.debateId.toString());

    if (!debate) {
      return [];
    }

    return [
      {
        _id: debate._id.toString(),
        title: debate.title,
        category: debate.category,
        type: debate.type,

        status: getDebateStatus(debate),

        stance: participant.stance,
        joinedAt: participant.joinedAt,
      },
    ];
  });

  return {
    user: {
      _id: user._id.toString(),
      name: user.name,
      username: user.username,
      avatar: user.avatar ?? null,
      createdAt: user.createdAt,
    },

    reputation,

    statistics: {
      debatesJoined,
      argumentsSubmitted,
      bestArguments: reputation.bestArguments,
    },

    streak,

    recentDebates,
  };
}

// GET PUBLIC PROFILE BY USERNAME

export async function getPublicProfile(username: string) {
  const user = await User.findOne({
    username,
  })
    .select("_id")
    .lean();

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return getProfileById(user._id.toString());
}

// UPDATE PROFILE

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: input,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("_id name username avatar createdAt");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return {
    _id: user._id.toString(),
    name: user.name,
    username: user.username,
    avatar: user.avatar ?? null,
    createdAt: user.createdAt,
  };
}
