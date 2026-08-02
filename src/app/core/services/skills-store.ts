import { DestroyRef, Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import { SessionsStore } from './sessions-store';
import type { Skill, SkillInput } from '../models/skill';

const STORAGE_KEY = 'skills';

@Injectable({ providedIn: 'root' })
export class SkillsStore {
  private readonly storage = inject(STORAGE_ADAPTER);
  private readonly sessionsStore = inject(SessionsStore);
  private hasLoggedCorruption = false;

  // Content-based equality: a multi-tab reconcile that reads back identical data must not
  // mark the signal dirty, or the persist effect below would write it straight back out,
  // firing another 'storage' event in the other tab and looping indefinitely.
  private readonly _skills = signal<readonly Skill[]>(this.readWithFallback(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  readonly skills: Signal<readonly Skill[]> = this._skills.asReadonly();

  constructor() {
    effect(() => {
      this.storage.write(STORAGE_KEY, this._skills());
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
    this._skills.set(this.readWithFallback());
  }

  /** Overwrites the store contents with exactly the given skills, ids and all. Used to seed guest/demo data. */
  replaceAll(skills: readonly Skill[]): void {
    this._skills.set(skills);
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
    this.storage.write(STORAGE_KEY, this._skills());
  }

  private readWithFallback(): readonly Skill[] {
    try {
      const value = this.storage.read<readonly Skill[]>(STORAGE_KEY);
      if (value === null) return [];
      if (!Array.isArray(value)) throw new Error('Stored skills value is not an array');
      return value;
    } catch (error) {
      if (!this.hasLoggedCorruption) {
        this.hasLoggedCorruption = true;
        console.error('Failed to load skills from storage, falling back to empty', error);
      }
      return [];
    }
  }

  add(input: SkillInput): Skill {
    const skill: Skill = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    this._skills.update((skills) => [...skills, skill]);
    return skill;
  }

  update(id: string, changes: Partial<SkillInput>): void {
    this._skills.update((skills) =>
      skills.map((skill) => (skill.id === id ? { ...skill, ...changes } : skill)),
    );
  }

  /** Removes the skill and cascade-deletes its sessions. */
  remove(id: string): void {
    this._skills.update((skills) => skills.filter((skill) => skill.id !== id));
    this.sessionsStore.removeForSkill(id);
  }

  byId(id: string): Signal<Skill | undefined> {
    return computed(() => this._skills().find((skill) => skill.id === id));
  }
}
