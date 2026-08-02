import { Injectable, Signal, inject, signal } from '@angular/core';
import type { Account, AuthMode } from '../models/account';
import { DelegatingStorageAdapter } from '../storage/delegating-adapter';
import { LocalStorageAdapter } from '../storage/local-storage-adapter';
import { MemoryAdapter } from '../storage/memory-adapter';
import { SkillsStore } from './skills-store';
import { SessionsStore } from './sessions-store';
import { loadSeedData } from '../seed/seed-data';
import { todayLocal } from '../utils/local-date';

const ACCOUNTS_KEY = 'accounts';
const SESSION_KEY = 'session';

/**
 * Simulated, client-side-only authentication. Accounts and password hashes live in
 * localStorage under an unscoped `_auth` namespace; this is a portfolio-project
 * convenience, NOT a security boundary — anyone with access to the browser's storage
 * can read or forge accounts. Passwords are never stored in plaintext: each is hashed
 * with SHA-256 (via `crypto.subtle.digest`) salted per account.
 */
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly delegatingAdapter = inject(DelegatingStorageAdapter);
  private readonly skillsStore = inject(SkillsStore);
  private readonly sessionsStore = inject(SessionsStore);
  private readonly authStorage = new LocalStorageAdapter('_auth');

  private readonly _mode = signal<AuthMode>('anonymous');
  private readonly _currentAccount = signal<Account | null>(null);

  readonly mode: Signal<AuthMode> = this._mode.asReadonly();
  readonly currentAccount: Signal<Account | null> = this._currentAccount.asReadonly();

  constructor() {
    const sessionAccountId = this.authStorage.read<string>(SESSION_KEY);
    if (sessionAccountId === null) return;

    const account = this.findAccountById(sessionAccountId);
    if (account) this.activateAccount(account);
    else this.authStorage.remove(SESSION_KEY);
  }

  async signUp(email: string, password: string): Promise<void> {
    const normalizedEmail = normalizeEmail(email);
    if (this.findAccountByEmail(normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const salt = generateSalt();
    const account: Account = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      passwordHash: await hashPassword(password, salt),
      salt,
      createdAt: new Date().toISOString(),
    };

    this.writeAccounts([...this.readAccounts(), account]);
    this.activateAccount(account);
  }

  async signIn(email: string, password: string): Promise<void> {
    const account = this.findAccountByEmail(normalizeEmail(email));
    if (!account) throw new Error('No account found with this email.');

    const hash = await hashPassword(password, account.salt);
    if (hash !== account.passwordHash) throw new Error('Incorrect password.');

    this.activateAccount(account);
  }

  signOut(): void {
    this.authStorage.remove(SESSION_KEY);
    this._mode.set('anonymous');
    this._currentAccount.set(null);
    this.switchStorage(new MemoryAdapter());
  }

  enterGuestMode(): void {
    this.authStorage.remove(SESSION_KEY);
    this._mode.set('guest');
    this._currentAccount.set(null);
    this.switchStorage(new MemoryAdapter());

    const { skills, sessions } = loadSeedData(todayLocal());
    this.skillsStore.replaceAll(skills);
    this.sessionsStore.replaceAll(sessions);
  }

  async resetPassword(email: string, newPassword: string): Promise<void> {
    const normalizedEmail = normalizeEmail(email);
    const account = this.findAccountByEmail(normalizedEmail);
    if (!account) throw new Error('No account found with this email.');

    const updated: Account = {
      ...account,
      passwordHash: await hashPassword(newPassword, account.salt),
    };
    this.writeAccounts(
      this.readAccounts().map((existing) => (existing.id === account.id ? updated : existing)),
    );
  }

  private activateAccount(account: Account): void {
    this.authStorage.write(SESSION_KEY, account.id);
    this._currentAccount.set(account);
    this._mode.set('account');
    this.switchStorage(new LocalStorageAdapter(account.id));
  }

  /**
   * Points STORAGE_ADAPTER at a new backing adapter, then reloads the stores from it.
   * Flushes each store to the *outgoing* adapter first — the stores' own persist
   * `effect()`s would do this eventually, but not necessarily before the `setActive`
   * below runs, and a zoneless app gives no guarantee those effects flush between two
   * synchronous calls. Without an explicit flush here, an in-flight mutation (e.g. a
   * skill just added) could still be pending when the adapter swaps, and land in the
   * next account's storage instead of the one it was meant for.
   */
  private switchStorage(adapter: MemoryAdapter | LocalStorageAdapter): void {
    this.skillsStore.flush();
    this.sessionsStore.flush();
    this.delegatingAdapter.setActive(adapter);
    this.skillsStore.reload();
    this.sessionsStore.reload();
  }

  private readAccounts(): readonly Account[] {
    return this.authStorage.read<readonly Account[]>(ACCOUNTS_KEY) ?? [];
  }

  private writeAccounts(accounts: readonly Account[]): void {
    this.authStorage.write(ACCOUNTS_KEY, accounts);
  }

  private findAccountByEmail(normalizedEmail: string): Account | undefined {
    return this.readAccounts().find((account) => account.email === normalizedEmail);
  }

  private findAccountById(id: string): Account | undefined {
    return this.readAccounts().find((account) => account.id === id);
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function generateSalt(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return bytesToHex(bytes);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(salt + password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(new Uint8Array(digest));
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
