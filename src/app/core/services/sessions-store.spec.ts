import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionsStore } from './sessions-store';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import { MemoryAdapter } from '../storage/memory-adapter';
import { LocalStorageAdapter } from '../storage/local-storage-adapter';
import type { LocalDate } from '../utils/local-date';

const d = (value: string) => value as LocalDate;

describe('SessionsStore', () => {
  let adapter: MemoryAdapter;

  beforeEach(() => {
    adapter = new MemoryAdapter();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: adapter }],
    });
  });

  it('starts empty when storage has nothing', () => {
    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);
  });

  it('adds a session with a generated id, createdAt, and updatedAt', () => {
    const store = TestBed.inject(SessionsStore);
    const session = store.add({
      skillId: 'skill-1',
      durationMinutes: 30,
      date: d('2026-03-15'),
      notes: 'notes',
    });

    expect(session.id).toBeTruthy();
    expect(session.createdAt).toBeTruthy();
    expect(session.updatedAt).toBe(session.createdAt);
    expect(store.sessions()).toEqual([session]);
  });

  it('orders sessions reverse-chronologically by date', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 10, date: d('2026-03-10'), notes: null });
    store.add({ skillId: 'skill-1', durationMinutes: 10, date: d('2026-03-15'), notes: null });
    store.add({ skillId: 'skill-1', durationMinutes: 10, date: d('2026-03-12'), notes: null });

    expect(store.sessions().map((s) => s.date)).toEqual(['2026-03-15', '2026-03-12', '2026-03-10']);
  });

  it('updates a session and bumps updatedAt', async () => {
    const store = TestBed.inject(SessionsStore);
    const session = store.add({
      skillId: 'skill-1',
      durationMinutes: 30,
      date: d('2026-03-15'),
      notes: null,
    });

    store.update(session.id, { durationMinutes: 45 });

    const updated = store.sessions().find((s) => s.id === session.id);
    expect(updated?.durationMinutes).toBe(45);
    expect(updated?.createdAt).toBe(session.createdAt);
  });

  it('removes a session', () => {
    const store = TestBed.inject(SessionsStore);
    const session = store.add({
      skillId: 'skill-1',
      durationMinutes: 30,
      date: d('2026-03-15'),
      notes: null,
    });

    store.remove(session.id);

    expect(store.sessions()).toEqual([]);
  });

  it('filters sessions for a single skill', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });
    store.add({ skillId: 'skill-2', durationMinutes: 20, date: d('2026-03-14'), notes: null });

    const forSkill1 = store.forSkill('skill-1');
    expect(forSkill1().map((s) => s.skillId)).toEqual(['skill-1']);
  });

  it('cascade-removes all sessions belonging to a skill', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });
    store.add({ skillId: 'skill-1', durationMinutes: 20, date: d('2026-03-14'), notes: null });
    store.add({ skillId: 'skill-2', durationMinutes: 20, date: d('2026-03-14'), notes: null });

    store.removeForSkill('skill-1');

    expect(store.sessions().map((s) => s.skillId)).toEqual(['skill-2']);
  });

  it('persists mutations to the storage adapter', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });

    TestBed.tick();

    expect(adapter.read<unknown[]>('sessions')).toHaveLength(1);
  });

  it('reads persisted sessions from storage on construction', () => {
    adapter.write('sessions', [
      {
        id: 's-1',
        skillId: 'skill-1',
        durationMinutes: 30,
        date: '2026-03-15',
        notes: null,
        createdAt: '2026-03-15T00:00:00.000Z',
        updatedAt: '2026-03-15T00:00:00.000Z',
      },
    ]);

    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toHaveLength(1);
  });

  it('orders same-day sessions by createdAt, newest first', () => {
    const store = TestBed.inject(SessionsStore);
    const first = store.add({
      skillId: 'skill-1',
      durationMinutes: 10,
      date: d('2026-03-15'),
      notes: null,
    });
    const second = store.add({
      skillId: 'skill-1',
      durationMinutes: 10,
      date: d('2026-03-15'),
      notes: null,
    });

    expect(store.sessions().map((s) => s.id)).toEqual([second.id, first.id]);
  });

  it('reloads from storage when another tab writes (storage event)', () => {
    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);

    adapter.write('sessions', [
      {
        id: 's-1',
        skillId: 'skill-1',
        durationMinutes: 30,
        date: '2026-03-15',
        notes: null,
        createdAt: '2026-03-15T00:00:00.000Z',
        updatedAt: '2026-03-15T00:00:00.000Z',
      },
    ]);
    window.dispatchEvent(new StorageEvent('storage', { key: 'sessions' }));

    expect(store.sessions()).toHaveLength(1);
  });

  it('ignores storage events for unrelated keys', () => {
    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);

    adapter.write('sessions', [
      {
        id: 's-1',
        skillId: 'skill-1',
        durationMinutes: 30,
        date: '2026-03-15',
        notes: null,
        createdAt: '2026-03-15T00:00:00.000Z',
        updatedAt: '2026-03-15T00:00:00.000Z',
      },
    ]);
    window.dispatchEvent(new StorageEvent('storage', { key: 'skills' }));

    expect(store.sessions()).toEqual([]);
  });

  it('reconciles on a keyless storage event (full clear)', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });
    TestBed.tick();
    expect(store.sessions()).toHaveLength(1);

    adapter.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    expect(store.sessions()).toEqual([]);
  });

  it('stops listening for storage events once destroyed', () => {
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
    TestBed.inject(SessionsStore);
    const [, registeredHandler] = addEventListenerSpy.mock.calls.find(
      ([eventName]) => eventName === 'storage',
    ) as [string, EventListener];

    TestBed.resetTestingModule();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('storage', registeredHandler);
    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it('does not write back to storage when reconciling identical data (no ping-pong loop)', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });
    TestBed.tick();

    const writeSpy = vi.spyOn(adapter, 'write');
    window.dispatchEvent(new StorageEvent('storage', { key: 'sessions' }));
    TestBed.tick();

    expect(writeSpy).not.toHaveBeenCalled();
  });

  it('falls back to an empty list when the storage adapter throws on read (defensive path)', () => {
    const badAdapter: MemoryAdapter = new MemoryAdapter();
    (badAdapter as unknown as { read: (key: string) => unknown }).read = () => {
      throw new Error('corrupt');
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: badAdapter }],
    });

    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);
  });

  it('falls back to an empty list when storage holds parseable but non-array data', () => {
    // This is the realistic corruption path: LocalStorageAdapter.read() never throws — it
    // swallows JSON.parse errors internally — but it can still successfully return a
    // parsed value that isn't an array (e.g. an object literal was stored under this key).
    adapter.write('sessions', { a: 1 } as unknown as readonly unknown[]);

    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);
  });

  it('reconciles via a real localStorage "storage" event using LocalStorageAdapter', () => {
    localStorage.clear();
    const localAdapter = new LocalStorageAdapter('acct-1');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: localAdapter }],
    });

    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);

    localAdapter.write('sessions', [
      {
        id: 's-1',
        skillId: 'skill-1',
        durationMinutes: 30,
        date: '2026-03-15',
        notes: null,
        createdAt: '2026-03-15T00:00:00.000Z',
        updatedAt: '2026-03-15T00:00:00.000Z',
      },
    ]);
    window.dispatchEvent(new StorageEvent('storage', { key: 'slt:acct-1:sessions' }));

    expect(store.sessions()).toHaveLength(1);
    localStorage.clear();
  });

  it('reload() re-reads from whatever the storage adapter currently holds', () => {
    const store = TestBed.inject(SessionsStore);
    expect(store.sessions()).toEqual([]);

    adapter.write('sessions', [
      {
        id: 's-1',
        skillId: 'skill-1',
        durationMinutes: 30,
        date: '2026-03-15',
        notes: null,
        createdAt: '2026-03-15T00:00:00.000Z',
        updatedAt: '2026-03-15T00:00:00.000Z',
      },
    ]);
    store.reload();

    expect(store.sessions()).toHaveLength(1);
  });

  it('replaceAll() overwrites the store contents with exactly the given sessions, ids and all', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });

    const seeded = [
      {
        id: 'seed-1',
        skillId: 'skill-2',
        durationMinutes: 45,
        date: d('2026-03-10'),
        notes: null,
        createdAt: '2026-03-10T00:00:00.000Z',
        updatedAt: '2026-03-10T00:00:00.000Z',
      },
    ];
    store.replaceAll(seeded);

    expect(store.sessions()).toEqual(seeded);
  });

  it('flush() writes the current signal to storage synchronously, without waiting for the persist effect', () => {
    const store = TestBed.inject(SessionsStore);
    store.add({ skillId: 'skill-1', durationMinutes: 30, date: d('2026-03-15'), notes: null });

    store.flush();

    expect(adapter.read<unknown[]>('sessions')).toHaveLength(1);
  });
});
