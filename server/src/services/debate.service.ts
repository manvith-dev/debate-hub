import { Types } from "mongoose";

import type { HydratedDocument, QueryFilter } from "mongoose";

import { Debate } from "../models/debate.model.js";

import type { IDebate, DebateStatus } from "../models/debate.model.js";

import type {
  CreateDebateInput,
  UpdateDebateInput,
  ListDebatesInput,
} from "../validators/debate.validator.js";

import { getDebateStatus, getISTDate } from "../utils/debateLifecycle.js";

import { ApiError } from "../utils/ApiError.js";

// Convert a MongoDB document into an API response.
function serializeDebate(debate: HydratedDocument<IDebate>, now = new Date()) {
  return {
    _id: debate._id.toString(),
    title: debate.title,
    description: debate.description,
    category: debate.category,
    type: debate.type,

    creatorId: debate.creatorId?.toString() ?? null,

    rules: debate.rules,

    status: getDebateStatus(debate, now),

    startsAt: debate.startsAt,
    votingStartsAt: debate.votingStartsAt,
    endsAt: debate.endsAt,

    dailyDate: debate.dailyDate ?? null,

    createdAt: debate.createdAt,
    updatedAt: debate.updatedAt,
  };
}

// Hide future Daily Debates from public endpoints.
function publicFilter(now: Date): QueryFilter<IDebate> {
  return {
    $or: [
      { type: "community" },
      {
        type: "daily",
        startsAt: { $lte: now },
      },
    ],
  };
}

// Convert a calculated status into a MongoDB filter.
function statusFilter(status: DebateStatus, now: Date): QueryFilter<IDebate> {
  switch (status) {
    case "scheduled":
      return {
        startsAt: { $gt: now },
      };

    case "open":
      return {
        startsAt: { $lte: now },
        votingStartsAt: { $gt: now },
      };

    case "voting":
      return {
        votingStartsAt: { $lte: now },
        endsAt: { $gt: now },
      };

    case "completed":
      return {
        endsAt: { $lte: now },
      };
  }
}

// Escape special characters in user search input.
function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// CREATE DEBATE

export async function createDebate(userId: string, input: CreateDebateInput) {
  const now = new Date();

  const startsAt = input.startsAt ?? now;

  if (input.startsAt && startsAt < now) {
    throw new ApiError(400, "Debate start time cannot be in the past");
  }

  if (input.votingStartsAt <= startsAt) {
    throw new ApiError(400, "Voting must begin after the debate starts");
  }

  if (input.endsAt <= input.votingStartsAt) {
    throw new ApiError(400, "Debate must end after voting begins");
  }

  const debate = await Debate.create({
    title: input.title,
    description: input.description,
    category: input.category,
    rules: input.rules,

    type: "community",
    creatorId: new Types.ObjectId(userId),

    startsAt,
    votingStartsAt: input.votingStartsAt,
    endsAt: input.endsAt,
  });

  return serializeDebate(debate);
}

// GET ALL DEBATES

export async function listDebates(query: ListDebatesInput) {
  const now = new Date();

  const filters: QueryFilter<IDebate>[] = [publicFilter(now)];

  if (query.category) {
    filters.push({ category: query.category });
  }

  if (query.type) {
    filters.push({ type: query.type });
  }

  if (query.status) {
    filters.push(statusFilter(query.status, now));
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), "i");

    filters.push({
      $or: [{ title: regex }, { description: regex }],
    });
  }

  const filter: QueryFilter<IDebate> = {
    $and: filters,
  };

  const skip = (query.page - 1) * query.limit;

  const sort = query.sort === "endingSoon" ? "endsAt _id" : "-startsAt -_id";

  const [debates, total] = await Promise.all([
    Debate.find(filter).sort(sort).skip(skip).limit(query.limit),

    Debate.countDocuments(filter),
  ]);

  return {
    debates: debates.map((debate) => serializeDebate(debate, now)),

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// GET SINGLE DEBATE

export async function getDebateById(debateId: string) {
  const now = new Date();

  const debate = await Debate.findOne({
    _id: debateId,
    ...publicFilter(now),
  });

  if (!debate) {
    throw new ApiError(404, "Debate not found");
  }

  return serializeDebate(debate, now);
}

// Verify permissions for editing/deleting.

async function getOwnedScheduledDebate(debateId: string, userId: string) {
  const debate = await Debate.findById(debateId);

  if (!debate) {
    throw new ApiError(404, "Debate not found");
  }

  if (debate.type !== "community") {
    throw new ApiError(403, "Daily Debates cannot be modified");
  }

  if (debate.creatorId?.toString() !== userId) {
    throw new ApiError(403, "You do not own this debate");
  }

  if (getDebateStatus(debate) !== "scheduled") {
    throw new ApiError(409, "A debate cannot be modified after it starts");
  }

  return debate;
}

// UPDATE DEBATE

export async function updateDebate(
  debateId: string,
  userId: string,
  input: UpdateDebateInput,
) {
  await getOwnedScheduledDebate(debateId, userId);

  const updatedDebate = await Debate.findOneAndUpdate(
    {
      _id: debateId,
      creatorId: userId,
      type: "community",
      startsAt: { $gt: new Date() },
    },
    {
      $set: input,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedDebate) {
    throw new ApiError(409, "Debate can no longer be modified");
  }

  return serializeDebate(updatedDebate);
}

// DELETE DEBATE

export async function deleteDebate(debateId: string, userId: string) {
  await getOwnedScheduledDebate(debateId, userId);

  const result = await Debate.deleteOne({
    _id: debateId,
    creatorId: userId,
    type: "community",
    startsAt: { $gt: new Date() },
  });

  if (result.deletedCount !== 1) {
    throw new ApiError(409, "Debate can no longer be deleted");
  }
}

// GET TODAY'S DAILY DEBATE

export async function getDailyDebate() {
  const now = new Date();

  const debate = await Debate.findOne({
    type: "daily",
    dailyDate: getISTDate(now),
    startsAt: { $lte: now },
  });

  if (!debate) {
    throw new ApiError(404, "No Daily Debate scheduled for today");
  }

  return serializeDebate(debate, now);
}

// GET PREVIOUS DAILY DEBATES

export async function getDailyDebateHistory(query: ListDebatesInput) {
  return listDebates({
    ...query,
    type: "daily",
    status: "completed",
  });
}
