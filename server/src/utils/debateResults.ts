import type { Opinion } from "../models/debateVote.model.js";

export const MIN_DECISIVE_VOTES = 3;

export type DebateWinner = "for" | "against" | "draw" | "inconclusive";

export interface OpinionCounts {
  for: number;
  against: number;
  undecided: number;
  total: number;
}

export interface OpinionPair {
  initial: Opinion | null;
  final: Opinion | null;
  count: number;
}

function emptyCounts(): OpinionCounts {
  return {
    for: 0,
    against: 0,
    undecided: 0,
    total: 0,
  };
}

function addOpinion(counts: OpinionCounts, opinion: Opinion, count: number) {
  counts[opinion] += count;
  counts.total += count;
}

export function calculateWinner(votes: OpinionCounts): DebateWinner {
  const decisiveVotes = votes.for + votes.against;

  if (decisiveVotes < MIN_DECISIVE_VOTES) {
    return "inconclusive";
  }

  if (votes.for === votes.against) {
    return "draw";
  }

  return votes.for > votes.against ? "for" : "against";
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

export function calculateDebateResults(pairs: OpinionPair[]) {
  const initial = emptyCounts();
  const final = emptyCounts();

  const matchedInitial = emptyCounts();
  const matchedFinal = emptyCounts();

  const transitions = {
    for: {
      for: 0,
      against: 0,
      undecided: 0,
    },

    against: {
      for: 0,
      against: 0,
      undecided: 0,
    },

    undecided: {
      for: 0,
      against: 0,
      undecided: 0,
    },
  };

  let changedOpinions = 0;

  for (const pair of pairs) {
    if (pair.initial !== null) {
      addOpinion(initial, pair.initial, pair.count);
    }

    if (pair.final !== null) {
      addOpinion(final, pair.final, pair.count);
    }

    if (pair.initial !== null && pair.final !== null) {
      addOpinion(matchedInitial, pair.initial, pair.count);

      addOpinion(matchedFinal, pair.final, pair.count);

      transitions[pair.initial][pair.final] += pair.count;

      if (pair.initial !== pair.final) {
        changedOpinions += pair.count;
      }
    }
  }

  const matchedVoters = matchedInitial.total;

  const forChange = matchedFinal.for - matchedInitial.for;

  const againstChange = matchedFinal.against - matchedInitial.against;

  const undecidedChange = matchedFinal.undecided - matchedInitial.undecided;

  function percentagePointChange(change: number) {
    if (matchedVoters === 0) {
      return null;
    }

    return round((change / matchedVoters) * 100);
  }

  let mostPersuasiveSide: "for" | "against" | null = null;

  if (forChange > 0 && forChange > againstChange) {
    mostPersuasiveSide = "for";
  } else if (againstChange > 0 && againstChange > forChange) {
    mostPersuasiveSide = "against";
  }

  return {
    winner: calculateWinner(final),

    minimumDecisiveVotes: MIN_DECISIVE_VOTES,

    decisiveVotes: final.for + final.against,

    initial,
    final,

    opinionShift: {
      matchedVoters,

      changedOpinions,

      changedPercentage:
        matchedVoters > 0
          ? round((changedOpinions / matchedVoters) * 100)
          : null,

      initial: matchedInitial,
      final: matchedFinal,

      percentagePointChange: {
        for: percentagePointChange(forChange),
        against: percentagePointChange(againstChange),
        undecided: percentagePointChange(undecidedChange),
      },

      mostPersuasiveSide,

      transitions,
    },
  };
}
