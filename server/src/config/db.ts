import mongoose from "mongoose";
import dns from "node:dns";
import { env } from "./env.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

export async function connectDB() {
  await mongoose.connect(env.MONGODB_URI);

  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
