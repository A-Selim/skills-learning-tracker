import sampleData from './sample-skills.json';
import type { Skill } from '../models/skill';
import type { Session } from '../models/session';
import { addDays, diffInDays, parseLocalDate, toLocalDate } from '../utils/local-date';
import type { LocalDate } from '../utils/local-date';

interface SeedSkill {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly goal: { readonly type: 'weekly' | 'total'; readonly targetHours: number } | null;
  readonly createdAt: string;
}

interface SeedSession {
  readonly id: string;
  readonly skillId: string;
  readonly durationMinutes: number;
  readonly date: string;
  readonly notes: string | null;
  readonly createdAt: string;
}

interface SeedFile {
  readonly skills: readonly SeedSkill[];
  readonly sessions: readonly SeedSession[];
}

// The dataset's newest session — every date is shifted forward relative to this anchor so
// the demo's streaks read as live relative to whatever "today" actually is.
const NEWEST_SAMPLE_DATE = requireLocalDate('2026-03-19');

function requireLocalDate(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed) throw new Error(`Invalid seed date: ${value}`);
  return parsed;
}

// Shifts an ISO timestamp by whole calendar days, preserving its local time-of-day, by
// routing the date component through addDays rather than adding raw milliseconds — ms
// arithmetic can land on the wrong local calendar day across a DST transition.
// Exported only for direct unit testing of the DST-safety property; not part of the
// module's public surface for consumers.
export function shiftIsoTimestamp(iso: string, offsetDays: number): string {
  const original = new Date(iso);
  const shiftedDate = addDays(toLocalDate(original), offsetDays);
  const [year, month, day] = shiftedDate.split('-').map(Number);
  const shifted = new Date(original);
  shifted.setFullYear(year, month - 1, day);
  return shifted.toISOString();
}

export function loadSeedData(today: LocalDate): { skills: Skill[]; sessions: Session[] } {
  const data = sampleData as SeedFile;
  const offsetDays = diffInDays(NEWEST_SAMPLE_DATE, today);

  const skills: Skill[] = data.skills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    color: skill.color,
    goal: skill.goal,
    createdAt: skill.createdAt,
  }));

  const sessions: Session[] = data.sessions.map((session) => {
    const createdAt = shiftIsoTimestamp(session.createdAt, offsetDays);
    return {
      id: session.id,
      skillId: session.skillId,
      durationMinutes: session.durationMinutes,
      date: addDays(requireLocalDate(session.date), offsetDays),
      notes: session.notes,
      createdAt,
      updatedAt: createdAt,
    };
  });

  return { skills, sessions };
}
