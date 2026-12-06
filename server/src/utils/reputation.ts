export const REPUTATION = {
  HELPFUL_VOTE: 2,
  UNHELPFUL_VOTE: -1,
  BEST_ARGUMENT: 15,
  DAILY_PARTICIPATION: 5,
} as const;

export function calculateArgumentPoints(
  helpful: number,
  unhelpful: number,
): number {
  return Math.max(
    0,
    helpful * REPUTATION.HELPFUL_VOTE + unhelpful * REPUTATION.UNHELPFUL_VOTE,
  );
}

export function qualifiesForDailyBonus(
  helpful: number,
  unhelpful: number,
): boolean {
  return helpful >= 1 && helpful > unhelpful;
}

const DAY = 24 * 60 * 60 * 1000;

function previousDate(date: string): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() - DAY)
    .toISOString()
    .slice(0, 10);
}

export function calculateStreak(dates: string[], today: string) {
  const sorted = [...new Set(dates)].sort();

  const dateSet = new Set(sorted);

  let longest = 0;
  let running = 0;
  let previous: string | null = null;

  for (const date of sorted) {
    if (previous !== null && previousDate(date) === previous) {
      running++;
    } else {
      running = 1;
    }

    longest = Math.max(longest, running);

    previous = date;
  }

  let current = 0;

  let cursor = dateSet.has(today) ? today : previousDate(today);

  while (dateSet.has(cursor)) {
    current++;
    cursor = previousDate(cursor);
  }

  return {
    current,
    longest,
    totalDays: sorted.length,
    lastDate: sorted.at(-1) ?? null,
  };
}
