import { describe, expect, it } from 'vitest';
import { formatDuration, formatHours, parseDuration } from './duration';

describe('parseDuration', () => {
  it.each([
    ['45', 45],
    ['45m', 45],
    ['45 min', 45],
    ['  90  ', 90],
    ['1h 30m', 90],
    ['1h30m', 90],
    ['1h', 60],
    ['2 h 5 m', 125],
    ['1.5', 90],
    ['0.5', 30],
    ['2.25', 135],
    ['1:30', 90],
    ['0:45', 45],
  ])('parses %s as %i minutes', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it.each(['', '   ', 'abc', '-30', '0', '1h -30m', '1..5'])('rejects %s', (input) => {
    expect(parseDuration(input)).toBeNull();
  });

  it('rounds fractional minutes to the nearest whole minute', () => {
    expect(parseDuration('1.51')).toBe(91);
  });
});

describe('formatDuration', () => {
  it.each([
    [45, '45m'],
    [60, '1h'],
    [90, '1h 30m'],
    [125, '2h 5m'],
  ])('formats %i as %s', (minutes, expected) => expect(formatDuration(minutes)).toBe(expected));
});

describe('formatHours', () => {
  it('renders one decimal place, trimming a trailing .0', () => {
    expect(formatHours(2850)).toBe('47.5h');
    expect(formatHours(120)).toBe('2h');
  });
});
