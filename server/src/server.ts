import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { Participant } from "./models/participant.model.js";
import { Argument } from "./models/argument.model.js";
import { ArgumentVote } from "./models/argumentVote.model.js";

import { DebateVote } from "./models/debateVote.model.js";

import { Debate } from "./models/debate.model.js";

import { PointTransaction } from "./models/pointTransaction.model.js";

import { startReputationWorker } from "./utils/reputationWorker.js";

import { createServer } from "node:http";

import { initializeSocket } from "./sockets/socket.js";

import { Report } from "./models/report.model.js";

async function startServer() {
  try {
    await connectDB();

    await Debate.init();
    await Participant.init();
    await Argument.init();
    await ArgumentVote.init();
    await DebateVote.init();
    await PointTransaction.init();
    await Report.init();

    const httpServer = createServer(app);

    const io = initializeSocket(httpServer, env.CLIENT_URL);

    let stopWorker: (() => void) | undefined;

    httpServer.listen(env.PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${env.PORT}`);

      console.log("Socket.IO initialized");

      stopWorker = startReputationWorker();
    });

    process.once("SIGTERM", () => {
      stopWorker?.();
      io.close();
    });
  } catch (error) {
    console.error("Server startup failed:", error);

    process.exit(1);
  }
}

startServer();
