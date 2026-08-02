import type { StorageAdapter } from './storage-adapter';

/**
 * localStorage-backed StorageAdapter for account mode. Keys are namespaced per account
 * as `slt:<accountId>:<collection>` so multiple accounts never collide in the same origin.
 *
 * Not `@Injectable` — it takes a runtime accountId, so it is constructed with `new` inside
 * a factory provider (e.g. `{ provide: STORAGE_ADAPTER, useFactory: () => new LocalStorageAdapter(id) }`)
 * rather than resolved directly by DI.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private readonly loggedCorruptKeys = new Set<string>();

  constructor(private readonly accountId: string) {}

  private namespacedKey(key: string): string {
    return `slt:${this.accountId}:${key}`;
  }

  read<T>(key: string): T | null {
    const namespacedKey = this.namespacedKey(key);
    const raw = localStorage.getItem(namespacedKey);
    if (raw === null) return null;

    try {
      return JSON.parse(raw) as T;
    } catch (error) {
      if (!this.loggedCorruptKeys.has(namespacedKey)) {
        this.loggedCorruptKeys.add(namespacedKey);
        console.error(
          `Corrupt localStorage value for "${namespacedKey}", falling back to empty`,
          error,
        );
      }
      return null;
    }
  }

  write<T>(key: string, value: T): void {
    localStorage.setItem(this.namespacedKey(key), JSON.stringify(value));
  }

  remove(key: string): void {
    localStorage.removeItem(this.namespacedKey(key));
  }

  clear(): void {
    const prefix = `slt:${this.accountId}:`;
    for (const storageKey of Object.keys(localStorage)) {
      if (storageKey.startsWith(prefix)) localStorage.removeItem(storageKey);
    }
  }

  keyFor(key: string): string {
    return this.namespacedKey(key);
  }
}
