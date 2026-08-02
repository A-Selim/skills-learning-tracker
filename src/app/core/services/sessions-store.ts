import { DestroyRef, Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import type { Session, SessionInput } from '../models/session';

const STORAGE_KEY = 'sessions';

@Injectable({ providedIn: 'root' })
export class SessionsStore {
  private readonly storage = inject(STORAGE_ADAPTER);
  private hasLoggedCorruption = false;

  // Content-based equality: a multi-tab reconcile that reads back identical data must not
  // mark the signal dirty, or the persist effect below would write it straight back out,
  // firing another 'storage' event in the other tab and looping indefinitely.
  private readonly _sessions = signal<readonly Session[]>(this.readWithFallback(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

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
      const onStorage = (event: StorageEvent): void => {
        // event.key === null signals a full storage clear (or clear() call) rather than a
        // write to a single key — reconcile in that case too. Otherwise, only react to
        // writes to this store's own key; unrelated keys (e.g. the other store's) must
        // not trigger a reload.
        if (event.key !== null && event.key !== this.storage.keyFor(STORAGE_KEY)) return;
        this.reload();
      };
      window.addEventListener('storage', onStorage);
      inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
    }
  }

  /**
   * Re-reads from the storage adapter. Used after `STORAGE_ADAPTER`'s active backend is
   * swapped (e.g. by `Auth` on sign-in/sign-out/guest-entry) so this store's in-memory
   * signal picks up the newly active account's data instead of the previous one's.
   */
  reload(): void {
    this._sessions.set(this.readWithFallback());
  }

  /** Overwrites the store contents with exactly the given sessions, ids and all. Used to seed guest/demo data. */
  replaceAll(sessions: readonly Session[]): void {
    this._sessions.set(sessions);
  }

  /**
   * Synchronously writes the current in-memory signal to whatever adapter is currently
   * active. The persist `effect()` above does the same thing, but only once Angular's
   * change-detection scheduler gets around to flushing it — which, for a zoneless app, is
   * not guaranteed to happen before the next synchronous call. `Auth` calls this right
   * before swapping `STORAGE_ADAPTER`'s active backend, so an in-flight mutation is
   * guaranteed to land in the outgoing account's storage rather than racing the swap and
   * silently writing into the next account's.
   */
  flush(): void {
    this.storage.write(STORAGE_KEY, this._sessions());
  }

  private readWithFallback(): readonly Session[] {
    try {
      const value = this.storage.read<readonly Session[]>(STORAGE_KEY);
      if (value === null) return [];
      if (!Array.isArray(value)) throw new Error('Stored sessions value is not an array');
      return value;
    } catch (error) {
      if (!this.hasLoggedCorruption) {
        this.hasLoggedCorruption = true;
        console.error('Failed to load sessions from storage, falling back to empty', error);
      }
      return [];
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
