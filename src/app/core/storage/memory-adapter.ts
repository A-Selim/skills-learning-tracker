import { Injectable } from '@angular/core';
import type { StorageAdapter } from './storage-adapter';

/**
 * In-memory implementation of StorageAdapter, used for guest mode — data lives only
 * for the lifetime of the instance and vanishes on reload.
 */
@Injectable()
export class MemoryAdapter implements StorageAdapter {
  private readonly store = new Map<string, unknown>();

  read<T>(key: string): T | null {
    return this.store.has(key) ? (this.store.get(key) as T) : null;
  }

  write<T>(key: string, value: T): void {
    this.store.set(key, value);
  }

  remove(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  keyFor(key: string): string {
    return key;
  }
}
