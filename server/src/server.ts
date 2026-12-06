import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { Participant } from "./models/participant.model.js";
import { Argument } from "./models/argument.model.js";
import { ArgumentVote } from "./models/argumentVote.model.js";

import { DebateVote } from "./models/debateVote.model.js";

async function startServer() {
  try {
    await connectDB();

    await Participant.init();
    await Argument.init();

    await ArgumentVote.init();
    await DebateVote.init();

    app.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();
