import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "../config/db.js";
import { Debate } from "../models/debate.model.js";
import { dailyTopics } from "../data/dailyTopics.js";

import { getISTDate } from "../utils/debateLifecycle.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

async function seedDailyDebates() {
  try {
    await connectDB();

    // Ensure indexes are initialized.
    await Debate.init();

    const startDate = z.iso.date().parse(process.argv[2] ?? getISTDate());

    const firstDay = new Date(`${startDate}T00:00:00.000Z`);

    let created = 0;

    for (let i = 0; i < dailyTopics.length; i++) {
      const topic = dailyTopics[i]!;

      const date = new Date(firstDay.getTime() + i * DAY);

      const dailyDate = date.toISOString().slice(0, 10);

      const startsAt = new Date(`${dailyDate}T00:00:00+05:30`);

      const votingStartsAt = new Date(startsAt.getTime() + 20 * HOUR);

      const endsAt = new Date(startsAt.getTime() + DAY);

      const now = new Date();

      const result = await Debate.updateOne(
        {
          type: "daily",
          dailyDate,
        },
        {
          $setOnInsert: {
            ...topic,

            type: "daily",
            creatorId: null,
            dailyDate,

            startsAt,
            votingStartsAt,
            endsAt,

            rules: [
              "Respect other participants.",
              "Support claims with evidence where possible.",
              "Challenge arguments, not individuals.",
            ],

            createdAt: now,
            updatedAt: now,
          },
        },
        {
          upsert: true,
          timestamps: false,
        },
      );

      if (result.upsertedCount > 0) {
        created++;
        console.log(`CREATED: ${dailyDate}`);
      } else {
        console.log(`SKIPPED: ${dailyDate}`);
      }
    }

    console.log(`${created} new Daily Debates created`);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDailyDebates();
