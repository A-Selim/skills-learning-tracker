import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSeedData, shiftIsoTimestamp } from './seed-data';
import { calculateStreak } from '../utils/streaks';
import { diffInDays, parseLocalDate, toLocalDate } from '../utils/local-date';
import type { LocalDate } from '../utils/local-date';

// Vitest runs in Node (via jsdom), where `process.env.TZ` controls the runtime's local
// timezone for `Date`. `@types/node` isn't part of this project's tsconfig, so declare
// just the slice used here rather than pulling in the full Node ambient types.
declare const process: { env: { TZ?: string } };

function localDate(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed) throw new Error(`Invalid test date: ${value}`);
  return parsed;
}

describe('loadSeedData', () => {
  it('loads exactly 6 skills and 47 sessions', () => {
    const { skills, sessions } = loadSeedData(localDate('2026-03-19'));
    expect(skills).toHaveLength(6);
    expect(sessions).toHaveLength(47);
  });

  it('resolves every session skillId to a real skill', () => {
    const { skills, sessions } = loadSeedData(localDate('2026-03-19'));
    const skillIds = new Set(skills.map((skill) => skill.id));
    for (const session of sessions) {
      expect(skillIds.has(session.skillId)).toBe(true);
    }
  });

  it('never shifts a date into the future, regardless of when "today" is', () => {
    const today = localDate('2026-08-02');
    const { sessions } = loadSeedData(today);
    for (const session of sessions) {
      expect(diffInDays(session.date, today)).toBeGreaterThanOrEqual(0);
    }
  });

  it('sets each session updatedAt equal to its (shifted) createdAt', () => {
    const { sessions } = loadSeedData(localDate('2026-08-02'));
    for (const session of sessions) {
      expect(session.updatedAt).toBe(session.createdAt);
    }
  });

  it('preserves every gap, cluster, and streak when shifting dates forward', () => {
    const today = localDate('2026-08-02');
    const { skills, sessions } = loadSeedData(today);

    const streakFor = (name: string) => {
      const skill = skills.find((s) => s.name === name);
      if (!skill) throw new Error(`Missing skill: ${name}`);
      const dates = sessions.filter((s) => s.skillId === skill.id).map((s) => s.date);
      return calculateStreak(dates, today);
    };

    expect(streakFor('Spanish').current).toBe(8);
    expect(streakFor('Spanish').status).toBe('active');

    expect(streakFor('Cooking').current).toBe(0);
    expect(streakFor('Cooking').status).toBe('broken');

    expect(streakFor('UI Design').current).toBe(2);
    expect(streakFor('UI Design').status).toBe('active');

    expect(streakFor('AI Engineering').current).toBe(1);
    expect(streakFor('AI Engineering').status).toBe('active');
  });

  describe('shiftIsoTimestamp DST safety', () => {
    const originalTz = process.env.TZ;

    beforeEach(() => {
      // Force a zone that actually observes DST so the assertion is deterministic
      // regardless of which timezone the test runner's host happens to be in.
      process.env.TZ = 'America/New_York';
    });

    afterEach(() => {
      process.env.TZ = originalTz;
    });

    it('keeps the local calendar day anchored to the shifted date across a spring-forward transition', () => {
      // 2026-03-01T23:30 America/New_York (EST, UTC-5) shifted forward 10 days lands
      // after the 2026-03-08 spring-forward transition. Naive ms arithmetic reinterprets
      // the instant under the new UTC-4 offset and drifts the local wall-clock time past
      // midnight onto 2026-03-12, one day later than addDays-based date math gives.
      const iso = '2026-03-02T04:30:00.000Z'; // 2026-03-01T23:30 local (EST)
      const offsetDays = 10;

      const shifted = shiftIsoTimestamp(iso, offsetDays);

      expect(toLocalDate(new Date(shifted))).toBe('2026-03-11');
    });
  });

  it('leaves data unshifted when "today" matches the dataset\'s newest session date', () => {
    const today = localDate('2026-03-19');
    const { sessions } = loadSeedData(today);
    const s001 = sessions.find((s) => s.id === 's-001');
    expect(s001?.date).toBe('2026-03-19');
    expect(s001?.createdAt).toBe('2026-03-19T18:30:00.000Z');
  });
});
