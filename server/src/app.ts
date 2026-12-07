import argumentRoutes from "./routes/argument.routes.js";

import authRoutes from "./routes/auth.routes.js";

import cookieParser from "cookie-parser";

import cors from "cors";

import debateRoutes from "./routes/debate.routes.js";

import { env } from "./config/env.js";

import express from "express";

import { fileURLToPath } from "node:url";

import helmet from "helmet";

import mongoose from "mongoose";

import participantRoutes from "./routes/participant.routes.js";

import path from "node:path";

import reportRoutes from "./routes/report.routes.js";

import reputationRoutes from "./routes/reputation.routes.js";

import { validateOrigin } from "./middleware/origin.middleware.js";

import voteRoutes from "./routes/vote.routes.js";

import {
  apiLimiter,
  loginLimiter,
  registerLimiter,
} from "./middleware/rateLimit.middleware.js";

import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

app.disable("x-powered-by");

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const socketOrigin = new URL(env.CLIENT_URL).origin.replace(/^http/, "ws");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", socketOrigin],
      },
    },
  }),
);

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Rate limiting
app.use("/api", apiLimiter);

app.post("/api/auth/login", loginLimiter);
app.post("/api/auth/register", registerLimiter);

app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,

    data: {
      status: databaseConnected ? "healthy" : "unavailable",

      database: databaseConnected ? "connected" : "disconnected",

      uptime: Math.floor(process.uptime()),
    },
  });
});

// Routes
app.use("/api/auth", validateOrigin(env.CLIENT_URL), authRoutes);

app.use("/api/debates", debateRoutes);
app.use("/api/debates", participantRoutes);

app.use("/api", argumentRoutes);
app.use("/api", voteRoutes);
app.use("/api", reputationRoutes);
app.use("/api", reportRoutes);

if (env.NODE_ENV === "production") {
  const clientDist = fileURLToPath(
    new URL("../../client/dist/", import.meta.url),
  );

  app.use(
    express.static(clientDist, {
      index: false,
    }),
  );

  app.use((req, res, next) => {
    if (
      req.path === "/api" ||
      req.path.startsWith("/api/") ||
      req.path.startsWith("/socket.io") ||
      req.method !== "GET" ||
      !req.accepts("html")
    ) {
      return next();
    }

    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// Existing 404 middleware
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Existing global error handler
app.use(errorHandler);

export default app;
