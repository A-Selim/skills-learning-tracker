import { DestroyRef, Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import type { Session, SessionInput } from '../models/session';

const STORAGE_KEY = 'sessions';

function loadInitialSessions(read: <T>(key: string) => T | null): readonly Session[] {
  try {
    return read<readonly Session[]>(STORAGE_KEY) ?? [];
  } catch (error) {
    console.error('Failed to load sessions from storage, falling back to empty', error);
    return [];
  }
}

@Injectable({ providedIn: 'root' })
export class SessionsStore {
  private readonly storage = inject(STORAGE_ADAPTER);

  // Content-based equality: a multi-tab reconcile that reads back identical data must not
  // mark the signal dirty, or the persist effect below would write it straight back out,
  // firing another 'storage' event in the other tab and looping indefinitely.
  private readonly _sessions = signal<readonly Session[]>(
    loadInitialSessions(this.storage.read.bind(this.storage)),
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  readonly sessions: Signal<readonly Session[]> = computed(() =>
    // Reverse first so a stable sort resolves same-millisecond createdAt ties as
    // most-recently-added-first, matching what a user would expect to see.
    [...this._sessions()]
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
  );

  constructor() {
    effect(() => {
      this.storage.write(STORAGE_KEY, this._sessions());
    });

    if (typeof window !== 'undefined') {
      const onStorage = (): void => {
        this._sessions.set(this.storage.read<readonly Session[]>(STORAGE_KEY) ?? []);
      };
      window.addEventListener('storage', onStorage);
      inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
    }
  }

  add(input: SessionInput): Session {
    const now = new Date().toISOString();
    const session: Session = { ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    this._sessions.update((sessions) => [...sessions, session]);
    return session;
  }

  update(id: string, changes: Partial<SessionInput>): void {
    const now = new Date().toISOString();
    this._sessions.update((sessions) =>
      sessions.map((session) =>
        session.id === id ? { ...session, ...changes, updatedAt: now } : session,
      ),
    );
  }

  remove(id: string): void {
    this._sessions.update((sessions) => sessions.filter((session) => session.id !== id));
  }

  /** Cascade delete used by SkillsStore.remove(). */
  removeForSkill(skillId: string): void {
    this._sessions.update((sessions) => sessions.filter((session) => session.skillId !== skillId));
  }

  forSkill(skillId: string): Signal<readonly Session[]> {
    return computed(() => this.sessions().filter((session) => session.skillId === skillId));
  }
}
