import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";

import authRoutes from "./routes/auth.routes.js";
import debateRoutes from "./routes/debate.routes.js";
import participantRoutes from "./routes/participant.routes.js";
import argumentRoutes from "./routes/argument.routes.js";
import voteRoutes from "./routes/vote.routes.js";
import reputationRoutes from "./routes/reputation.routes.js";

import reportRoutes from "./routes/report.routes.js";

import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json({ limit: "100kb" }));

app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Debate Hub API is running",
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/debates", debateRoutes);

app.use("/api/debates", participantRoutes);

app.use("/api", argumentRoutes);

app.use("/api", voteRoutes);

app.use("/api", reputationRoutes);

app.use("/api", reportRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;
