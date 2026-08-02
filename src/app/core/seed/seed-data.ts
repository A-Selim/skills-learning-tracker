import sampleData from './sample-skills.json';
import type { Skill } from '../models/skill';
import type { Session } from '../models/session';
import { addDays, diffInDays, parseLocalDate } from '../utils/local-date';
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

function shiftIsoTimestamp(iso: string, offsetDays: number): string {
  const MS_PER_DAY = 86_400_000;
  return new Date(new Date(iso).getTime() + offsetDays * MS_PER_DAY).toISOString();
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
