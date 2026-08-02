export type LocalDate = string & { readonly __brand: 'LocalDate' };

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toLocalDate(value: Date): LocalDate {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}` as LocalDate;
}

export function todayLocal(now: Date = new Date()): LocalDate {
  return toLocalDate(now);
}

export function parseLocalDate(value: string): LocalDate | null {
  const match = PATTERN.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return toLocalDate(date) === value ? (value as LocalDate) : null;
}

function toDate(date: LocalDate): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const d = toDate(date);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
}

function toUtcMidnight(date: LocalDate): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function diffInDays(from: LocalDate, to: LocalDate): number {
  const MS_PER_DAY = 86_400_000;
  // Compare at UTC midnight so the subtraction cannot be skewed by a DST shift.
  return Math.round((toUtcMidnight(to) - toUtcMidnight(from)) / MS_PER_DAY);
}

export function startOfWeek(date: LocalDate): LocalDate {
  const d = toDate(date);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  return addDays(date, -offset);
}

export function eachDay(from: LocalDate, to: LocalDate): LocalDate[] {
  const out: LocalDate[] = [];
  for (let cursor = from; diffInDays(cursor, to) >= 0; cursor = addDays(cursor, 1))
    out.push(cursor);
  return out;
}
