import { describe, expect, it } from 'vitest';
import { aggregateByDay, buildHeatmapGrid, levelFor } from './heatmap';
import type { LocalDate } from './local-date';
import type { Session } from '../models/session';

const d = (value: string) => value as LocalDate;

function makeSession(overrides: Partial<Session> & Pick<Session, 'id' | 'skillId'>): Session {
  return {
    durationMinutes: 30,
    date: d('2026-03-15'),
    notes: null,
    createdAt: '2026-03-15T10:00:00.000Z',
    updatedAt: '2026-03-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('aggregateByDay', () => {
  it('sums minutes per day across skills', () => {
    const sessions = [
      makeSession({ id: 's1', skillId: 'guitar', durationMinutes: 30, date: d('2026-03-15') }),
      makeSession({ id: 's2', skillId: 'spanish', durationMinutes: 45, date: d('2026-03-15') }),
    ];
    const day = aggregateByDay(sessions).get(d('2026-03-15'));
    expect(day?.minutes).toBe(75);
    expect(day?.sessionCount).toBe(2);
    expect([...(day?.skillIds ?? [])].sort()).toEqual(['guitar', 'spanish']);
  });

  it('narrows to a single skill when skillId is passed', () => {
    const sessions = [
      makeSession({ id: 's1', skillId: 'guitar', durationMinutes: 30, date: d('2026-03-15') }),
      makeSession({ id: 's2', skillId: 'spanish', durationMinutes: 45, date: d('2026-03-15') }),
    ];
    const day = aggregateByDay(sessions, 'guitar').get(d('2026-03-15'));
    expect(day?.minutes).toBe(30);
    expect(day?.sessionCount).toBe(1);
    expect(day?.skillIds).toEqual(['guitar']);
  });
});

describe('levelFor', () => {
  it.each([
    [0, 0],
    [29, 1],
    [30, 2],
    [59, 2],
    [60, 3],
    [119, 3],
    [120, 4],
  ])('maps %i minutes to level %i', (minutes, level) => {
    expect(levelFor(minutes)).toBe(level);
  });
});

describe('buildHeatmapGrid', () => {
  it('produces Monday-aligned weeks, padding the leading and trailing partial weeks', () => {
    const from = d('2026-03-04'); // Wednesday
    const to = d('2026-03-12'); // Thursday
    const weeks = buildHeatmapGrid(new Map(), from, to);

    for (const week of weeks) {
      expect(week.days).toHaveLength(7);
    }
    expect(weeks[0].days[0].date).toBe('2026-03-02'); // Monday of from's week
    const lastWeek = weeks[weeks.length - 1];
    expect(lastWeek.days[6].date).toBe('2026-03-15'); // Sunday of to's week
  });

  it('flags exactly one cell as today, and every date after `to` as future', () => {
    const from = d('2026-03-09');
    const to = d('2026-03-12');
    const allCells = buildHeatmapGrid(new Map(), from, to).flatMap((week) => week.days);

    const todayCells = allCells.filter((cell) => cell.isToday);
    expect(todayCells).toHaveLength(1);
    expect(todayCells[0].date).toBe(to);

    for (const cell of allCells) {
      expect(cell.isFuture).toBe(cell.date > to);
    }
  });

  it('carries aggregate data and level onto the matching cell', () => {
    const from = d('2026-03-09');
    const to = d('2026-03-12');
    const sessions = [makeSession({ id: 's1', skillId: 'guitar', durationMinutes: 60, date: to })];
    const aggregates = aggregateByDay(sessions);
    const allCells = buildHeatmapGrid(aggregates, from, to).flatMap((week) => week.days);

    const cell = allCells.find((c) => c.date === to);
    expect(cell?.level).toBe(3);
    expect(cell?.aggregate?.minutes).toBe(60);

    const emptyCell = allCells.find((c) => c.date === from);
    expect(emptyCell?.level).toBe(0);
    expect(emptyCell?.aggregate).toBeNull();
  });
});
