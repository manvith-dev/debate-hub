import type { IDebate, DebateStatus } from "../models/debate.model.js";

export function getDebateStatus(
  debate: Pick<IDebate, "startsAt" | "votingStartsAt" | "endsAt">,
  now = new Date(),
): DebateStatus {
  if (now < debate.startsAt) {
    return "scheduled";
  }

  if (now < debate.votingStartsAt) {
    return "open";
  }

  if (now < debate.endsAt) {
    return "voting";
  }

  return "completed";
}

export function getISTDate(now = new Date()): string {
  const IST_OFFSET = 330 * 60 * 1000;

  return new Date(now.getTime() + IST_OFFSET).toISOString().slice(0, 10);
}
