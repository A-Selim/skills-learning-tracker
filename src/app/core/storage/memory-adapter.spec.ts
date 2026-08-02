import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryAdapter } from './memory-adapter';

describe('MemoryAdapter', () => {
  let adapter: MemoryAdapter;

  beforeEach(() => {
    adapter = new MemoryAdapter();
  });

  it('returns null for a key that was never written', () => {
    expect(adapter.read('missing')).toBeNull();
  });

  it('round-trips a value through write and read', () => {
    adapter.write('skills', [{ id: '1' }]);
    expect(adapter.read('skills')).toEqual([{ id: '1' }]);
  });

  it('removes a key', () => {
    adapter.write('skills', [{ id: '1' }]);
    adapter.remove('skills');
    expect(adapter.read('skills')).toBeNull();
  });

  it('clears every key', () => {
    adapter.write('skills', [{ id: '1' }]);
    adapter.write('sessions', [{ id: '2' }]);
    adapter.clear();
    expect(adapter.read('skills')).toBeNull();
    expect(adapter.read('sessions')).toBeNull();
  });

  it('does not persist across separate instances (session-based)', () => {
    adapter.write('skills', [{ id: '1' }]);
    const other = new MemoryAdapter();
    expect(other.read('skills')).toBeNull();
  });
});
