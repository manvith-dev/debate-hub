import mongoose from "mongoose";
import { createServer } from "node:http";

import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

import { Debate } from "./models/debate.model.js";
import { Participant } from "./models/participant.model.js";
import { Argument } from "./models/argument.model.js";
import { ArgumentVote } from "./models/argumentVote.model.js";
import { DebateVote } from "./models/debateVote.model.js";
import { PointTransaction } from "./models/pointTransaction.model.js";
import { Report } from "./models/report.model.js";

import { initializeSocket } from "./sockets/socket.js";
import { startReputationWorker } from "./utils/reputationWorker.js";

async function startServer() {
  try {
    await connectDB();

    // Initialize database indexes
    await Debate.init();
    await Participant.init();
    await Argument.init();
    await ArgumentVote.init();
    await DebateVote.init();
    await PointTransaction.init();
    await Report.init();

    // Initialize HTTP and Socket.IO servers
    const httpServer = createServer(app);

    const io = initializeSocket(httpServer, env.CLIENT_URL);

    let stopWorker: (() => Promise<void>) | undefined;

    httpServer.listen(env.PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${env.PORT}`);

      console.log("Socket.IO initialized");

      stopWorker = startReputationWorker();
    });

    // =====================================
    // GRACEFUL SHUTDOWN
    // =====================================

    let shuttingDown = false;

    async function shutdown(signal: string) {
      if (shuttingDown) {
        return;
      }

      shuttingDown = true;

      console.log(`[SERVER] Received ${signal}. Shutting down...`);

      const forceExit = setTimeout(() => {
        console.error("[SERVER] Shutdown timed out");
        process.exit(1);
      }, 30_000);

      forceExit.unref();

      try {
        // Stop scheduling new reputation jobs.
        const workerDone = stopWorker?.();

        // Close Socket.IO and HTTP server.
        await new Promise<void>((resolve) => {
          io.close(() => resolve());
        });

        // Wait for active reputation processing.
        await workerDone;

        // Disconnect MongoDB.
        await mongoose.disconnect();

        console.log("[SERVER] Shutdown complete");

        process.exitCode = 0;
      } catch (error) {
        console.error("[SERVER] Shutdown failed:", error);
        process.exitCode = 1;
      } finally {
        clearTimeout(forceExit);
      }
    }

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });

    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();
