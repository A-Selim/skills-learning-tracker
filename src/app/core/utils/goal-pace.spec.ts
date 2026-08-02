import { describe, expect, it } from 'vitest';
import { calculateGoalProgress } from './goal-pace';
import type { LocalDate } from './local-date';
import type { Goal } from '../models/skill';
import type { Session } from '../models/session';

const d = (value: string) => value as LocalDate;

function makeSession(
  overrides: Partial<Session> & Pick<Session, 'id' | 'durationMinutes' | 'date'>,
): Session {
  return {
    skillId: 'guitar',
    notes: null,
    createdAt: '2026-03-15T10:00:00.000Z',
    updatedAt: '2026-03-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('calculateGoalProgress — total goals', () => {
  const goal: Goal = { type: 'total', targetHours: 10 }; // 600 minutes

  it('reports percent of the total target logged', () => {
    const sessions = [makeSession({ id: 's1', durationMinutes: 300, date: d('2026-03-01') })];
    const result = calculateGoalProgress(goal, sessions, d('2026-03-18'));
    expect(result.percent).toBe(50);
    expect(result.loggedMinutes).toBe(300);
    expect(result.targetMinutes).toBe(600);
    expect(result.remainingMinutes).toBe(300);
    expect(result.status).toBe('on-track');
  });

  it('is complete at 100% or more, and never reports behind (no deadline)', () => {
    const zeroLogged = calculateGoalProgress(goal, [], d('2026-03-18'));
    expect(zeroLogged.status).toBe('on-track');

    const overLogged = calculateGoalProgress(
      goal,
      [makeSession({ id: 's1', durationMinutes: 700, date: d('2026-03-01') })],
      d('2026-03-18'),
    );
    expect(overLogged.status).toBe('complete');
    expect(overLogged.percent).toBe(100); // clamped
    expect(overLogged.remainingMinutes).toBe(0);
  });
});

describe('calculateGoalProgress — weekly goals', () => {
  const goal: Goal = { type: 'weekly', targetHours: 7 }; // 420 minutes/week

  it('is on-track on Monday with zero minutes logged — never shames at week start', () => {
    const result = calculateGoalProgress(goal, [], d('2026-03-16')); // a Monday
    expect(result.status).toBe('on-track');
    expect(result.loggedMinutes).toBe(0);
  });

  it('is ahead when logged exceeds expected pace by more than 10%', () => {
    // Wednesday: 2 full days elapsed since Monday → expected = 420 * 2/7 = 120min
    const sessions = [makeSession({ id: 's1', durationMinutes: 200, date: d('2026-03-17') })];
    const result = calculateGoalProgress(goal, sessions, d('2026-03-18'));
    expect(result.status).toBe('ahead');
  });

  it('is behind when logged trails expected pace by more than 10%', () => {
    const sessions = [makeSession({ id: 's1', durationMinutes: 50, date: d('2026-03-17') })];
    const result = calculateGoalProgress(goal, sessions, d('2026-03-18'));
    expect(result.status).toBe('behind');
  });

  it('is on-track within 10% of expected pace', () => {
    const sessions = [makeSession({ id: 's1', durationMinutes: 120, date: d('2026-03-17') })];
    const result = calculateGoalProgress(goal, sessions, d('2026-03-18'));
    expect(result.status).toBe('on-track');
  });

  it('is complete once the full weekly target is logged, regardless of pace', () => {
    const sessions = [makeSession({ id: 's1', durationMinutes: 420, date: d('2026-03-16') })];
    const result = calculateGoalProgress(goal, sessions, d('2026-03-17'));
    expect(result.status).toBe('complete');
  });

  it('only counts sessions from the current week', () => {
    const sessions = [
      makeSession({ id: 's1', durationMinutes: 400, date: d('2026-03-09') }), // last week
      makeSession({ id: 's2', durationMinutes: 60, date: d('2026-03-17') }), // this week
    ];
    const result = calculateGoalProgress(goal, sessions, d('2026-03-18'));
    expect(result.loggedMinutes).toBe(60);
  });
});
