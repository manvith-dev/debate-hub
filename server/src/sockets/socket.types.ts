export type DebateChangeType =
  | "arguments"
  | "participants"
  | "argument-votes"
  | "results";

export interface DebateChangeEvent {
  debateId: string;
  type: DebateChangeType;
}

export interface SocketResponse {
  success: boolean;
  message?: string;
}

export interface ClientToServerEvents {
  "debate:join": (
    debateId: string,
    callback?: (response: SocketResponse) => void,
  ) => void;

  "debate:leave": (debateId: string) => void;
}

export interface ServerToClientEvents {
  "debate:changed": (event: DebateChangeEvent) => void;

  "reputation:changed": (event: { debateId: string }) => void;
}
