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

async function startServer() {
  try {
    await connectDB();

    await Debate.init();
    await Participant.init();
    await Argument.init();
    await ArgumentVote.init();
    await DebateVote.init();
    await PointTransaction.init();

    app.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);

      startReputationWorker();
    });
  } catch (error) {
    console.error("Server startup failed:", error);

    process.exit(1);
  }
}

startServer();
