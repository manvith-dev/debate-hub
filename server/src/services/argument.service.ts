import mongoose, { Types } from "mongoose";
import type { HydratedDocument } from "mongoose";

import { Argument } from "../models/argument.model.js";
import { Participant } from "../models/participant.model.js";

import type { IArgument, ArgumentRelation } from "../models/argument.model.js";

import {
  requireOpenDebate,
  requireVisibleDebate,
  getPublicUsers,
} from "./participant.service.js";

import type {
  CreateArgumentInput,
  UpdateArgumentInput,
} from "../validators/argument.validator.js";

import type { PaginationInput } from "../validators/participant.validator.js";

import { buildArgumentTree } from "../utils/argumentTree.js";
import { ApiError } from "../utils/ApiError.js";

const MAX_DEPTH = 12;
const MAX_TREE_SIZE = 1000;

// Prepare arguments for the frontend.
async function serializeArguments(
  argumentsList: HydratedDocument<IArgument>[],
) {
  const authors = await getPublicUsers(
    argumentsList.map((argument) => argument.authorId),
  );

  return argumentsList.map((argument) => ({
    _id: argument._id.toString(),
    debateId: argument.debateId.toString(),
    authorId: argument.authorId.toString(),

    author: authors.get(argument.authorId.toString()) ?? null,

    parentId: argument.parentId?.toString() ?? null,

    stance: argument.stance,
    relation: argument.relation,

    title: argument.title,
    content: argument.content,
    sources: argument.sources,

    depth: argument.depth,
    replyCount: argument.replyCount,
    hasVotes: argument.hasVotes ?? false,

    createdAt: argument.createdAt,
    updatedAt: argument.updatedAt,
  }));
}

// CREATE ARGUMENT

export async function createArgument(
  debateId: string,
  userId: string,
  input: CreateArgumentInput,
) {
  const argument = await mongoose.connection.transaction(async (session) => {
    await requireOpenDebate(debateId, session);

    // Mark the user as having contributed.
    // This operation also prevents a concurrent leave request.
    const participant = await Participant.findOneAndUpdate(
      {
        debateId,
        userId,
      },
      {
        $set: { hasContributed: true },
      },
      {
        returnDocument: "after",
        session,
      },
    );

    if (!participant) {
      throw new ApiError(403, "Join this debate before submitting arguments");
    }

    let depth = 0;

    let relation: ArgumentRelation =
      participant.stance === "for" ? "support" : "challenge";

    // Handle replies.
    if (input.parentId) {
      const parent = await Argument.findOneAndUpdate(
        {
          _id: input.parentId,
          debateId,
        },
        {
          $inc: { replyCount: 1 },
        },
        {
          returnDocument: "after",
          session,
          timestamps: false,
        },
      );

      if (!parent) {
        throw new ApiError(404, "Parent argument not found in this debate");
      }

      depth = parent.depth + 1;

      if (depth > MAX_DEPTH) {
        throw new ApiError(409, "Maximum argument depth reached");
      }

      relation = input.relation!;
    }

    const [createdArgument] = await Argument.create(
      [
        {
          debateId: new Types.ObjectId(debateId),
          authorId: new Types.ObjectId(userId),

          parentId: input.parentId ? new Types.ObjectId(input.parentId) : null,

          stance: participant.stance,
          relation,

          title: input.title,
          content: input.content,
          sources: input.sources,

          depth,
          replyCount: 0,
        },
      ],
      { session },
    );

    return createdArgument!;
  });

  const [result] = await serializeArguments([argument]);

  return result!;
}

// GET ALL ARGUMENTS (PAGINATED)

export async function getArguments(debateId: string, query: PaginationInput) {
  await requireVisibleDebate(debateId);

  const filter = { debateId };

  const [argumentsList, total] = await Promise.all([
    Argument.find(filter)
      .sort("createdAt _id")
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),

    Argument.countDocuments(filter),
  ]);

  return {
    arguments: await serializeArguments(argumentsList),

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// GET ARGUMENT TREE

export async function getArgumentTree(debateId: string) {
  await requireVisibleDebate(debateId);

  const argumentsList = await Argument.find({
    debateId,
  })
    .sort("createdAt _id")
    .limit(MAX_TREE_SIZE + 1);

  if (argumentsList.length > MAX_TREE_SIZE) {
    throw new ApiError(
      409,
      "Argument tree is too large. Use paginated arguments.",
    );
  }

  const serialized = await serializeArguments(argumentsList);

  return buildArgumentTree(serialized);
}

// GET INDIVIDUAL ARGUMENT

export async function getArgumentById(argumentId: string) {
  const argument = await Argument.findById(argumentId);

  if (!argument) {
    throw new ApiError(404, "Argument not found");
  }

  await requireVisibleDebate(argument.debateId.toString());

  const [result] = await serializeArguments([argument]);

  return result!;
}

// GET DIRECT REPLIES

export async function getReplies(argumentId: string, query: PaginationInput) {
  const parent = await Argument.findById(argumentId);

  if (!parent) {
    throw new ApiError(404, "Argument not found");
  }

  await requireVisibleDebate(parent.debateId.toString());

  const filter = {
    debateId: parent.debateId,
    parentId: parent._id,
  };

  const [replies, total] = await Promise.all([
    Argument.find(filter)
      .sort("createdAt _id")
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),

    Argument.countDocuments(filter),
  ]);

  return {
    arguments: await serializeArguments(replies),

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// UPDATE ARGUMENT

export async function updateArgument(
  argumentId: string,
  userId: string,
  input: UpdateArgumentInput,
) {
  const argument = await Argument.findById(argumentId);

  if (!argument) {
    throw new ApiError(404, "Argument not found");
  }

  if (argument.authorId.toString() !== userId) {
    throw new ApiError(403, "You do not own this argument");
  }

  await requireOpenDebate(argument.debateId.toString());

  const updated = await Argument.findOneAndUpdate(
    {
      _id: argumentId,
      authorId: userId,
      replyCount: 0,
      hasVotes: { $ne: true },
    },
    {
      $set: input,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updated) {
    throw new ApiError(409, "Arguments with replies or votes cannot be edited");
  }

  const [result] = await serializeArguments([updated]);

  return result!;
}

// DELETE ARGUMENT

export async function deleteArgument(argumentId: string, userId: string) {
  return mongoose.connection.transaction(async (session) => {
    const argument = await Argument.findById(argumentId).session(session);

    if (!argument) {
      throw new ApiError(404, "Argument not found");
    }

    if (argument.authorId.toString() !== userId) {
      throw new ApiError(403, "You do not own this argument");
    }

    await requireOpenDebate(argument.debateId.toString(), session);

    const result = await Argument.deleteOne(
      {
        _id: argumentId,
        authorId: userId,
        replyCount: 0,
        hasVotes: { $ne: true },
      },
      { session },
    );

    if (result.deletedCount !== 1) {
      throw new ApiError(
        409,
        "Arguments with replies or votes cannot be deleted",
      );
    }

    if (argument.parentId) {
      const updatedParent = await Argument.updateOne(
        {
          _id: argument.parentId,
          debateId: argument.debateId,
          replyCount: { $gt: 0 },
        },
        {
          $inc: { replyCount: -1 },
        },
        {
          session,
          timestamps: false,
        },
      );

      if (updatedParent.matchedCount !== 1) {
        throw new Error("Invalid parent reply count");
      }
    }
    return argument.debateId.toString();
  });
}

// GET DEBATE STATISTICS

export async function getDebateStatistics(debateId: string) {
  await requireVisibleDebate(debateId);

  const [
    forParticipants,
    againstParticipants,
    totalArguments,
    forArguments,
    againstArguments,
  ] = await Promise.all([
    Participant.countDocuments({
      debateId,
      stance: "for",
    }),

    Participant.countDocuments({
      debateId,
      stance: "against",
    }),

    Argument.countDocuments({ debateId }),

    Argument.countDocuments({
      debateId,
      stance: "for",
    }),

    Argument.countDocuments({
      debateId,
      stance: "against",
    }),
  ]);

  return {
    participants: {
      total: forParticipants + againstParticipants,
      for: forParticipants,
      against: againstParticipants,
    },

    arguments: {
      total: totalArguments,
      for: forArguments,
      against: againstArguments,
    },
  };
}
