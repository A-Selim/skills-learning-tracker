import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageAdapter } from './local-storage-adapter';

describe('LocalStorageAdapter', () => {
  let adapter: LocalStorageAdapter;

  beforeEach(() => {
    localStorage.clear();
    adapter = new LocalStorageAdapter('acct-1');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null for a key that was never written', () => {
    expect(adapter.read('skills')).toBeNull();
  });

  it('round-trips a value through write and read', () => {
    adapter.write('skills', [{ id: '1' }]);
    expect(adapter.read('skills')).toEqual([{ id: '1' }]);
  });

  it('namespaces keys as slt:<accountId>:<collection>', () => {
    adapter.write('skills', [{ id: '1' }]);
    expect(localStorage.getItem('slt:acct-1:skills')).toBe(JSON.stringify([{ id: '1' }]));
  });

  it('keeps different accounts in separate namespaces', () => {
    adapter.write('skills', [{ id: '1' }]);
    const other = new LocalStorageAdapter('acct-2');
    expect(other.read('skills')).toBeNull();
  });

  it('removes a key', () => {
    adapter.write('skills', [{ id: '1' }]);
    adapter.remove('skills');
    expect(adapter.read('skills')).toBeNull();
  });

  it('clears only its own namespace', () => {
    adapter.write('skills', [{ id: '1' }]);
    const other = new LocalStorageAdapter('acct-2');
    other.write('skills', [{ id: '2' }]);

    adapter.clear();

    expect(adapter.read('skills')).toBeNull();
    expect(other.read('skills')).toEqual([{ id: '2' }]);
  });

  it('falls back to empty and logs once when the stored value is not valid JSON', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    localStorage.setItem('slt:acct-1:skills', '{not-json');

    expect(adapter.read('skills')).toBeNull();
    expect(adapter.read('skills')).toBeNull();

    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
