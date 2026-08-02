import { diffInDays, startOfWeek } from './local-date';
import type { LocalDate } from './local-date';
import type { Goal } from '../models/skill';
import type { Session } from '../models/session';

export type PaceStatus = 'ahead' | 'on-track' | 'behind' | 'complete';

export interface GoalProgress {
  readonly percent: number; // 0-100, clamped
  readonly loggedMinutes: number;
  readonly targetMinutes: number;
  readonly remainingMinutes: number;
  readonly status: PaceStatus;
}

function sumMinutes(sessions: readonly Session[]): number {
  return sessions.reduce((total, session) => total + session.durationMinutes, 0);
}

export function calculateGoalProgress(
  goal: Goal,
  sessions: readonly Session[],
  today: LocalDate,
): GoalProgress {
  const targetMinutes = goal.targetHours * 60;

  const relevantSessions =
    goal.type === 'weekly'
      ? sessions.filter((session) => startOfWeek(session.date) === startOfWeek(today))
      : sessions;

  const loggedMinutes = sumMinutes(relevantSessions);
  const percent =
    targetMinutes > 0 ? Math.min(100, Math.max(0, (loggedMinutes / targetMinutes) * 100)) : 100;
  const remainingMinutes = Math.max(targetMinutes - loggedMinutes, 0);

  const status = calculateStatus(goal, loggedMinutes, targetMinutes, today);

  return { percent, loggedMinutes, targetMinutes, remainingMinutes, status };
}

function calculateStatus(
  goal: Goal,
  loggedMinutes: number,
  targetMinutes: number,
  today: LocalDate,
): PaceStatus {
  if (loggedMinutes >= targetMinutes) return 'complete';
  if (goal.type === 'total') return 'on-track'; // no deadline — can never be behind

  const daysElapsed = diffInDays(startOfWeek(today), today); // 0 on Monday, 6 on Sunday
  const expectedMinutes = targetMinutes * (daysElapsed / 7);
  if (expectedMinutes <= 0) return 'on-track'; // week just started — never shame

  const ratio = loggedMinutes / expectedMinutes;
  if (ratio > 1.1) return 'ahead';
  if (ratio < 0.9) return 'behind';
  return 'on-track';
}
