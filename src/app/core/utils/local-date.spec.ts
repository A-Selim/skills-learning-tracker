import { describe, expect, it } from 'vitest';
import { addDays, diffInDays, eachDay, startOfWeek, toLocalDate, todayLocal } from './local-date';

describe('toLocalDate', () => {
  it('uses local calendar day, not UTC', () => {
    // 11:55 PM local on 2026-03-15 — UTC would roll this to the 16th in +HH zones
    expect(toLocalDate(new Date(2026, 2, 15, 23, 55))).toBe('2026-03-15');
  });

  it('pads single-digit months and days', () => {
    expect(toLocalDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('addDays / diffInDays', () => {
  it('crosses a month boundary', () => {
    expect(addDays(toLocalDate(new Date(2026, 0, 31)), 1)).toBe('2026-02-01');
  });

  it('crosses a DST boundary without drifting', () => {
    // US DST starts 2026-03-08; naive ms arithmetic loses an hour here
    expect(addDays(toLocalDate(new Date(2026, 2, 7)), 1)).toBe('2026-03-08');
    expect(addDays(toLocalDate(new Date(2026, 2, 8)), 1)).toBe('2026-03-09');
  });

  it('handles leap years', () => {
    expect(addDays(toLocalDate(new Date(2028, 1, 28)), 1)).toBe('2028-02-29');
  });

  it('returns signed day differences', () => {
    expect(diffInDays(toLocalDate(new Date(2026, 2, 1)), toLocalDate(new Date(2026, 2, 15)))).toBe(
      14,
    );
    expect(diffInDays(toLocalDate(new Date(2026, 2, 15)), toLocalDate(new Date(2026, 2, 1)))).toBe(
      -14,
    );
  });
});

describe('startOfWeek', () => {
  it('returns the Monday of the containing week', () => {
    expect(startOfWeek(toLocalDate(new Date(2026, 2, 15)))).toBe('2026-03-09'); // a Sunday
    expect(startOfWeek(toLocalDate(new Date(2026, 2, 9)))).toBe('2026-03-09'); // already Monday
  });
});

describe('eachDay', () => {
  it('is inclusive on both ends', () => {
    const days = eachDay(toLocalDate(new Date(2026, 2, 1)), toLocalDate(new Date(2026, 2, 3)));
    expect(days).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
  });
});

describe('todayLocal', () => {
  it('accepts an injected clock for deterministic tests', () => {
    expect(todayLocal(new Date(2026, 6, 4, 0, 1))).toBe('2026-07-04');
  });
});
