import { addDays, diffInDays } from './local-date';
import type { LocalDate } from './local-date';

export type StreakStatus = 'active' | 'at-risk' | 'broken';

export interface StreakInfo {
  readonly current: number;
  readonly longest: number;
  readonly status: StreakStatus;
  readonly lastPracticedOn: LocalDate | null;
}

export function calculateStreak(dates: readonly LocalDate[], today: LocalDate): StreakInfo {
  const uniqueSorted = Array.from(new Set(dates))
    .filter((date) => diffInDays(date, today) >= 0) // drop future-dated sessions
    .sort();

  if (uniqueSorted.length === 0) {
    return { current: 0, longest: 0, status: 'broken', lastPracticedOn: null };
  }

  const practicedSet = new Set(uniqueSorted);
  const lastPracticedOn = uniqueSorted[uniqueSorted.length - 1];

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    run = diffInDays(uniqueSorted[i - 1], uniqueSorted[i]) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  const countBackFrom = (start: LocalDate): number => {
    let count = 0;
    let cursor = start;
    while (practicedSet.has(cursor)) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  };

  const yesterday = addDays(today, -1);
  if (practicedSet.has(today)) {
    return { current: countBackFrom(today), longest, status: 'active', lastPracticedOn };
  }
  if (practicedSet.has(yesterday)) {
    return { current: countBackFrom(yesterday), longest, status: 'at-risk', lastPracticedOn };
  }
  return { current: 0, longest, status: 'broken', lastPracticedOn };
}
