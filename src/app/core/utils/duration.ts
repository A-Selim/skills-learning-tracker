const HOURS_MINUTES_PATTERN = /^(\d+):(\d{1,2})$/;
const UNIT_PATTERN = /^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in)?)?$/i;
const BARE_NUMBER_PATTERN = /^\d+(?:\.\d+)?$/;

function finalize(rawMinutes: number): number | null {
  const minutes = Math.round(rawMinutes);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
}

export function parseDuration(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === '') return null;

  const hoursMinutes = HOURS_MINUTES_PATTERN.exec(trimmed);
  if (hoursMinutes) {
    const [, hours, minutes] = hoursMinutes;
    return finalize(Number(hours) * 60 + Number(minutes));
  }

  const unitMatch = UNIT_PATTERN.exec(trimmed);
  if (unitMatch && (unitMatch[1] !== undefined || unitMatch[2] !== undefined)) {
    const hours = unitMatch[1] !== undefined ? Number(unitMatch[1]) : 0;
    const minutes = unitMatch[2] !== undefined ? Number(unitMatch[2]) : 0;
    return finalize(hours * 60 + minutes);
  }

  if (BARE_NUMBER_PATTERN.test(trimmed)) {
    const value = Number(trimmed);
    return finalize(trimmed.includes('.') ? value * 60 : value);
  }

  return null;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatHours(minutes: number): string {
  const rounded = (minutes / 60).toFixed(1);
  const trimmed = rounded.endsWith('.0') ? rounded.slice(0, -2) : rounded;
  return `${trimmed}h`;
}
