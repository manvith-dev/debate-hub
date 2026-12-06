import { Report } from "../models/report.model.js";
import { Argument } from "../models/argument.model.js";
import { User } from "../models/user.model.js";

import { requireVisibleDebate } from "./participant.service.js";

import type {
  CreateReportInput,
  ListReportsInput,
  ReviewReportInput,
} from "../validators/report.validator.js";

import { ApiError } from "../utils/ApiError.js";

// ADMIN AUTHORIZATION

export async function requireAdmin(userId: string) {
  const user = await User.findById(userId).select("role").lean();

  if (!user || user.role !== "admin") {
    throw new ApiError(403, "Administrator access required");
  }
}

// CREATE REPORT

export async function createReport(
  argumentId: string,
  userId: string,
  input: CreateReportInput,
) {
  const argument = await Argument.findById(argumentId);

  if (!argument) {
    throw new ApiError(404, "Argument not found");
  }

  await requireVisibleDebate(argument.debateId.toString());

  if (argument.authorId.toString() === userId) {
    throw new ApiError(403, "You cannot report your own argument");
  }

  try {
    const report = await Report.create({
      argumentId: argument._id,
      debateId: argument.debateId,
      reporterId: userId,

      reason: input.reason,
      description: input.description,

      argumentSnapshot: {
        title: argument.title,
        content: argument.content,
      },
    });

    return {
      _id: report._id.toString(),
      status: report.status,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new ApiError(409, "You have already reported this argument");
    }

    throw error;
  }
}

// GET ALL REPORTS (ADMIN)

export async function getReports(adminId: string, query: ListReportsInput) {
  await requireAdmin(adminId);

  const filter = {
    status: query.status,
  };

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .select("-__v")
      .sort("createdAt _id")
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),

    Report.countDocuments(filter),
  ]);

  return {
    reports,

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// REVIEW REPORT (ADMIN)

export async function reviewReport(
  reportId: string,
  adminId: string,
  input: ReviewReportInput,
) {
  await requireAdmin(adminId);

  const report = await Report.findOneAndUpdate(
    {
      _id: reportId,
      status: "pending",
    },
    {
      $set: {
        status: input.status,
        reviewedBy: adminId,
        reviewedAt: new Date(),
        reviewNote: input.note,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!report) {
    const exists = await Report.exists({
      _id: reportId,
    });

    if (!exists) {
      throw new ApiError(404, "Report not found");
    }

    throw new ApiError(409, "Report has already been reviewed");
  }

  return report;
}
