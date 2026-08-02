import { describe, expect, it } from 'vitest';
import { calculateStreak } from './streaks';
import type { LocalDate } from './local-date';

const d = (value: string) => value as LocalDate;
const TODAY = d('2026-03-15');

describe('calculateStreak', () => {
  it('returns zeros for no sessions', () => {
    expect(calculateStreak([], TODAY)).toEqual({
      current: 0,
      longest: 0,
      status: 'broken',
      lastPracticedOn: null,
    });
  });

  it('counts consecutive days ending today as active', () => {
    const result = calculateStreak([d('2026-03-13'), d('2026-03-14'), d('2026-03-15')], TODAY);
    expect(result.current).toBe(3);
    expect(result.status).toBe('active');
  });

  it('treats a streak ending yesterday as at risk, not broken', () => {
    const result = calculateStreak([d('2026-03-13'), d('2026-03-14')], TODAY);
    expect(result.current).toBe(2);
    expect(result.status).toBe('at-risk');
  });

  it('breaks a streak that ended two or more days ago', () => {
    const result = calculateStreak([d('2026-03-10'), d('2026-03-11')], TODAY);
    expect(result.current).toBe(0);
    expect(result.longest).toBe(2);
    expect(result.status).toBe('broken');
  });

  it('deduplicates multiple sessions on the same day', () => {
    const result = calculateStreak([d('2026-03-15'), d('2026-03-15'), d('2026-03-14')], TODAY);
    expect(result.current).toBe(2);
  });

  it('reports the longest historical streak alongside a shorter current one', () => {
    const dates = [
      d('2026-01-01'),
      d('2026-01-02'),
      d('2026-01-03'),
      d('2026-01-04'),
      d('2026-01-05'),
      d('2026-03-14'),
      d('2026-03-15'),
    ];
    const result = calculateStreak(dates, TODAY);
    expect(result.current).toBe(2);
    expect(result.longest).toBe(5);
  });

  it('handles unsorted input', () => {
    expect(
      calculateStreak([d('2026-03-15'), d('2026-03-13'), d('2026-03-14')], TODAY).current,
    ).toBe(3);
  });

  it('ignores future-dated sessions when computing the current streak', () => {
    expect(calculateStreak([d('2026-03-16'), d('2026-03-15')], TODAY).current).toBe(1);
  });
});
