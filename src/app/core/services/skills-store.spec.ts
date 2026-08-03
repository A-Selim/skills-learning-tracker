import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SkillsStore } from './skills-store';
import { SessionsStore } from './sessions-store';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import { MemoryAdapter } from '../storage/memory-adapter';
import { LocalStorageAdapter } from '../storage/local-storage-adapter';
import type { LocalDate } from '../utils/local-date';

const d = (value: string) => value as LocalDate;

describe('SkillsStore', () => {
  let adapter: MemoryAdapter;

  beforeEach(() => {
    adapter = new MemoryAdapter();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: adapter }],
    });
  });

  it('starts empty when storage has nothing', () => {
    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toEqual([]);
  });

  it('adds a skill with a generated id and createdAt', () => {
    const store = TestBed.inject(SkillsStore);
    const skill = store.add({ name: 'Spanish', color: '#059669', goal: null });

    expect(skill.id).toBeTruthy();
    expect(skill.createdAt).toBeTruthy();
    expect(store.skills()).toEqual([skill]);
  });

  it('updates a skill', () => {
    const store = TestBed.inject(SkillsStore);
    const skill = store.add({ name: 'Spanish', color: '#059669', goal: null });

    store.update(skill.id, { name: 'Spanish (Advanced)' });

    expect(store.byId(skill.id)()?.name).toBe('Spanish (Advanced)');
  });

  it('exposes a signal for a single skill by id', () => {
    const store = TestBed.inject(SkillsStore);
    const skill = store.add({ name: 'Guitar', color: '#8B5CF6', goal: null });

    expect(store.byId(skill.id)()).toEqual(skill);
    expect(store.byId('missing')()).toBeUndefined();
  });

  it('removes a skill', () => {
    const store = TestBed.inject(SkillsStore);
    const skill = store.add({ name: 'Guitar', color: '#8B5CF6', goal: null });

    store.remove(skill.id);

    expect(store.skills()).toEqual([]);
  });

  it('cascade-deletes sessions belonging to a removed skill', () => {
    const store = TestBed.inject(SkillsStore);
    const sessionsStore = TestBed.inject(SessionsStore);

    const spanish = store.add({ name: 'Spanish', color: '#059669', goal: null });
    const guitar = store.add({ name: 'Guitar', color: '#8B5CF6', goal: null });
    sessionsStore.add({
      skillId: spanish.id,
      durationMinutes: 30,
      date: d('2026-03-15'),
      notes: null,
    });
    sessionsStore.add({
      skillId: guitar.id,
      durationMinutes: 20,
      date: d('2026-03-14'),
      notes: null,
    });

    store.remove(spanish.id);
    TestBed.tick();

    expect(sessionsStore.sessions().map((s) => s.skillId)).toEqual([guitar.id]);
    expect(adapter.read<unknown[]>('sessions')).toHaveLength(1);
    expect(adapter.read<unknown[]>('skills')).toHaveLength(1);
  });

  it('reloads from storage when another tab writes (storage event)', () => {
    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toEqual([]);

    adapter.write('skills', [
      {
        id: 'skill-1',
        name: 'Spanish',
        color: '#059669',
        goal: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    window.dispatchEvent(new StorageEvent('storage', { key: 'skills' }));

    expect(store.skills()).toHaveLength(1);
  });

  it('ignores storage events for unrelated keys', () => {
    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toEqual([]);

    adapter.write('skills', [
      {
        id: 'skill-1',
        name: 'Spanish',
        color: '#059669',
        goal: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    window.dispatchEvent(new StorageEvent('storage', { key: 'sessions' }));

    expect(store.skills()).toEqual([]);
  });

  it('reconciles on a keyless storage event (full clear)', () => {
    const store = TestBed.inject(SkillsStore);
    store.add({ name: 'Spanish', color: '#059669', goal: null });
    TestBed.tick();
    expect(store.skills()).toHaveLength(1);

    adapter.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    expect(store.skills()).toEqual([]);
  });

  it('stops listening for storage events once destroyed', () => {
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
    TestBed.inject(SkillsStore);
    const [, registeredHandler] = addEventListenerSpy.mock.calls.find(
      ([eventName]) => eventName === 'storage',
    ) as [string, EventListener];

    TestBed.resetTestingModule();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('storage', registeredHandler);
    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it('does not write back to storage when reconciling identical data (no ping-pong loop)', () => {
    const store = TestBed.inject(SkillsStore);
    store.add({ name: 'Spanish', color: '#059669', goal: null });
    TestBed.tick();

    const writeSpy = vi.spyOn(adapter, 'write');
    window.dispatchEvent(new StorageEvent('storage', { key: 'skills' }));
    TestBed.tick();

    expect(writeSpy).not.toHaveBeenCalled();
  });

  it('persists mutations to the storage adapter', () => {
    const store = TestBed.inject(SkillsStore);
    store.add({ name: 'Spanish', color: '#059669', goal: null });

    TestBed.tick();

    expect(adapter.read<unknown[]>('skills')).toHaveLength(1);
  });

  it('falls back to an empty list when storage holds parseable but non-array data', () => {
    // Realistic corruption path: LocalStorageAdapter.read() never throws — it swallows
    // JSON.parse errors internally — but it can still return a successfully parsed value
    // that isn't an array (e.g. an object literal was stored under this key).
    adapter.write('skills', { a: 1 } as unknown as readonly unknown[]);

    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toEqual([]);
  });

  it('reads persisted skills from storage on construction', () => {
    adapter.write('skills', [
      {
        id: 'skill-1',
        name: 'Spanish',
        color: '#059669',
        goal: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toHaveLength(1);
  });

  it('reconciles via a real localStorage "storage" event using LocalStorageAdapter', () => {
    localStorage.clear();
    const localAdapter = new LocalStorageAdapter('acct-1');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: localAdapter }],
    });

    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toEqual([]);

    localAdapter.write('skills', [
      {
        id: 'skill-1',
        name: 'Spanish',
        color: '#059669',
        goal: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    window.dispatchEvent(new StorageEvent('storage', { key: 'slt:acct-1:skills' }));

    expect(store.skills()).toHaveLength(1);
    localStorage.clear();
  });

  it('reload() re-reads from whatever the storage adapter currently holds', () => {
    const store = TestBed.inject(SkillsStore);
    expect(store.skills()).toEqual([]);

    adapter.write('skills', [
      {
        id: 'skill-1',
        name: 'Spanish',
        color: '#059669',
        goal: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    store.reload();

    expect(store.skills()).toHaveLength(1);
  });

  it('replaceAll() overwrites the store contents with exactly the given skills, preserving ids and createdAt', () => {
    const store = TestBed.inject(SkillsStore);
    store.add({ name: 'Guitar', color: '#8B5CF6', goal: null });

    const seeded = [
      {
        id: 'seed-1',
        name: 'Spanish',
        color: '#059669',
        goal: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    store.replaceAll(seeded);

    expect(store.skills()).toEqual(seeded);
  });

  it('flush() writes the current signal to storage synchronously, without waiting for the persist effect', () => {
    const store = TestBed.inject(SkillsStore);
    store.add({ name: 'Spanish', color: '#059669', goal: null });

    store.flush();

    expect(adapter.read<unknown[]>('skills')).toHaveLength(1);
  });
});
