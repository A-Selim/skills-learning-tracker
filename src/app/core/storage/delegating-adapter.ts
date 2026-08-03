import { Injectable } from '@angular/core';
import { MemoryAdapter } from './memory-adapter';
import type { StorageAdapter } from './storage-adapter';

/**
 * Root-provided StorageAdapter that forwards every call to whichever adapter is
 * currently "active". `Auth` swaps the active adapter as the user moves between
 * anonymous, guest, and account modes — this lets `SkillsStore`/`SessionsStore` stay
 * simple root singletons that inject a single stable `STORAGE_ADAPTER` for the app's
 * lifetime, while the actual storage backend changes underneath them at runtime.
 *
 * Swapping the active adapter does not, by itself, make existing store signals re-read
 * their data — callers must also invoke the stores' `reload()` after `setActive()`.
 */
@Injectable({ providedIn: 'root' })
export class DelegatingStorageAdapter implements StorageAdapter {
  private active: StorageAdapter = new MemoryAdapter();

  setActive(adapter: StorageAdapter): void {
    this.active = adapter;
  }

  read<T>(key: string): T | null {
    return this.active.read<T>(key);
  }

  write<T>(key: string, value: T): void {
    this.active.write(key, value);
  }

  remove(key: string): void {
    this.active.remove(key);
  }

  clear(): void {
    this.active.clear();
  }

  keyFor(key: string): string {
    return this.active.keyFor(key);
  }
}
