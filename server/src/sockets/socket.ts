import type { Server as HttpServer } from "node:http";

import { Server } from "socket.io";

import { requireVisibleDebate } from "../services/participant.service.js";

import { objectIdSchema } from "../validators/debate.validator.js";

import type {
  ClientToServerEvents,
  ServerToClientEvents,
  DebateChangeType,
} from "./socket.types.js";

type SocketServer = Server<ClientToServerEvents, ServerToClientEvents>;

let io: SocketServer | undefined;

function getDebateRoom(debateId: string) {
  return `debate:${debateId.toLowerCase()}`;
}

export function initializeSocket(httpServer: HttpServer, clientUrl: string) {
  const allowedOrigin = new URL(clientUrl).origin;

  io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ["GET", "POST"],
      credentials: true,
    },

    allowRequest: (req, callback) => {
      const origin = req.headers.origin;

      callback(null, !origin || origin === allowedOrigin);
    },

    maxHttpBufferSize: 16 * 1024,
  });

  io.on("connection", (socket) => {
    let currentRoom: string | null = null;
    let requestedRoom: string | null = null;
    let generation = 0;
    let lastJoinAt = 0;

    socket.on("debate:join", async (rawId, callback) => {
      const respond = (response: { success: boolean; message?: string }) => {
        if (typeof callback === "function") {
          callback(response);
        }
      };

      const parsed = objectIdSchema.safeParse(rawId);

      if (!parsed.success) {
        respond({
          success: false,
          message: "Invalid debate ID",
        });

        return;
      }

      if (Date.now() - lastJoinAt < 250) {
        respond({
          success: false,
          message: "Too many subscription requests",
        });

        return;
      }

      lastJoinAt = Date.now();

      const debateId = parsed.data.toLowerCase();
      const room = getDebateRoom(debateId);

      requestedRoom = room;
      const requestGeneration = ++generation;

      try {
        await requireVisibleDebate(debateId);

        if (!socket.connected || generation !== requestGeneration) {
          respond({
            success: false,
            message: "Subscription superseded",
          });

          return;
        }

        if (currentRoom && currentRoom !== room) {
          socket.leave(currentRoom);
        }

        socket.join(room);

        currentRoom = room;

        respond({ success: true });
      } catch {
        respond({
          success: false,
          message: "Debate unavailable",
        });
      }
    });

    socket.on("debate:leave", (rawId) => {
      const parsed = objectIdSchema.safeParse(rawId);

      if (!parsed.success) {
        return;
      }

      const room = getDebateRoom(parsed.data);

      if (requestedRoom === room) {
        generation++;
        requestedRoom = null;
      }

      if (currentRoom === room) {
        socket.leave(room);
        currentRoom = null;
      }
    });
  });

  return io;
}

// Notify clients viewing a particular debate.
export function notifyDebateChanged(debateId: string, type: DebateChangeType) {
  io?.to(getDebateRoom(debateId)).emit("debate:changed", {
    debateId: debateId.toLowerCase(),
    type,
  });
}

// Notify clients that reputation data changed.
export function notifyReputationChanged(debateId: string) {
  io?.emit("reputation:changed", {
    debateId: debateId.toLowerCase(),
  });
}
