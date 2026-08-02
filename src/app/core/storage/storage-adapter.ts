import { InjectionToken } from '@angular/core';

export interface StorageAdapter {
  read<T>(key: string): T | null;
  write<T>(key: string, value: T): void;
  remove(key: string): void;
  clear(): void;
  /**
   * Returns the underlying storage key a logical key resolves to, i.e. the value that
   * would appear as `StorageEvent.key` for a write to this logical key. Lets consumers
   * of the adapter (e.g. multi-tab `storage` listeners) tell their own writes apart from
   * unrelated keys sharing the same origin.
   */
  keyFor(key: string): string;
}

export const STORAGE_ADAPTER = new InjectionToken<StorageAdapter>('STORAGE_ADAPTER');
