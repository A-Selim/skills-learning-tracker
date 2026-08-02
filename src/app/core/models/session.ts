import type { LocalDate } from '../utils/local-date';

export interface Session {
  readonly id: string;
  readonly skillId: string;
  readonly durationMinutes: number;
  readonly date: LocalDate; // 'YYYY-MM-DD', local calendar day
  readonly notes: string | null;
  readonly createdAt: string; // ISO timestamp, precise moment
  readonly updatedAt: string;
}

export type SessionInput = Omit<Session, 'id' | 'createdAt' | 'updatedAt'>;
