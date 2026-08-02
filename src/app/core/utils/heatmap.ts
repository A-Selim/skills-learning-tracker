import { addDays, diffInDays, eachDay, startOfWeek } from './local-date';
import type { LocalDate } from './local-date';
import type { Session } from '../models/session';

export interface DayAggregate {
  readonly date: LocalDate;
  readonly minutes: number;
  readonly sessionCount: number;
  readonly skillIds: readonly string[];
}

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapWeek {
  readonly days: readonly HeatmapCell[];
}

export interface HeatmapCell {
  readonly date: LocalDate;
  readonly level: HeatmapLevel;
  readonly aggregate: DayAggregate | null;
  readonly isFuture: boolean;
  readonly isToday: boolean;
}

export function aggregateByDay(
  sessions: readonly Session[],
  skillId?: string,
): ReadonlyMap<LocalDate, DayAggregate> {
  const filtered = skillId ? sessions.filter((session) => session.skillId === skillId) : sessions;

  const byDay = new Map<
    LocalDate,
    { minutes: number; sessionCount: number; skillIds: Set<string> }
  >();
  for (const session of filtered) {
    const entry = byDay.get(session.date) ?? {
      minutes: 0,
      sessionCount: 0,
      skillIds: new Set<string>(),
    };
    entry.minutes += session.durationMinutes;
    entry.sessionCount += 1;
    entry.skillIds.add(session.skillId);
    byDay.set(session.date, entry);
  }

  const result = new Map<LocalDate, DayAggregate>();
  for (const [date, entry] of byDay) {
    result.set(date, {
      date,
      minutes: entry.minutes,
      sessionCount: entry.sessionCount,
      skillIds: Array.from(entry.skillIds),
    });
  }
  return result;
}

export function levelFor(minutes: number): HeatmapLevel {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

// `to` doubles as "today" — the plan's signature carries no separate today
// parameter, and every real caller (Phase 7) passes todayLocal() as `to`.
export function buildHeatmapGrid(
  aggregates: ReadonlyMap<LocalDate, DayAggregate>,
  from: LocalDate,
  to: LocalDate,
): HeatmapWeek[] {
  const gridStart = startOfWeek(from);
  const gridEnd = addDays(startOfWeek(to), 6);
  const allDays = eachDay(gridStart, gridEnd);

  const weeks: HeatmapWeek[] = [];
  for (let i = 0; i < allDays.length; i += 7) {
    const days: HeatmapCell[] = allDays.slice(i, i + 7).map((date) => {
      const aggregate = aggregates.get(date) ?? null;
      return {
        date,
        level: levelFor(aggregate?.minutes ?? 0),
        aggregate,
        isFuture: diffInDays(to, date) > 0,
        isToday: date === to,
      };
    });
    weeks.push({ days });
  }
  return weeks;
}
