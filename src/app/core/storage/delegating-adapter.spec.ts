import { beforeEach, describe, expect, it } from 'vitest';
import { DelegatingStorageAdapter } from './delegating-adapter';
import { MemoryAdapter } from './memory-adapter';

describe('DelegatingStorageAdapter', () => {
  let delegator: DelegatingStorageAdapter;

  beforeEach(() => {
    delegator = new DelegatingStorageAdapter();
  });

  it('starts backed by an empty adapter', () => {
    expect(delegator.read('skills')).toBeNull();
  });

  it('forwards read/write/remove/clear to the active adapter', () => {
    const active = new MemoryAdapter();
    delegator.setActive(active);

    delegator.write('skills', [{ id: '1' }]);
    expect(active.read('skills')).toEqual([{ id: '1' }]);
    expect(delegator.read('skills')).toEqual([{ id: '1' }]);

    delegator.remove('skills');
    expect(active.read('skills')).toBeNull();

    delegator.write('sessions', [{ id: '2' }]);
    delegator.clear();
    expect(active.read('sessions')).toBeNull();
  });

  it('switching the active adapter changes what subsequent reads see', () => {
    const first = new MemoryAdapter();
    first.write('skills', [{ id: 'first' }]);
    delegator.setActive(first);
    expect(delegator.read('skills')).toEqual([{ id: 'first' }]);

    const second = new MemoryAdapter();
    second.write('skills', [{ id: 'second' }]);
    delegator.setActive(second);
    expect(delegator.read('skills')).toEqual([{ id: 'second' }]);
  });

  it('delegates keyFor to the active adapter', () => {
    const active = new MemoryAdapter();
    delegator.setActive(active);
    expect(delegator.keyFor('skills')).toBe(active.keyFor('skills'));
  });
});
