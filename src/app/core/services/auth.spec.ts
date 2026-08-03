import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Auth } from './auth';
import { SkillsStore } from './skills-store';
import { SessionsStore } from './sessions-store';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import { DelegatingStorageAdapter } from '../storage/delegating-adapter';

function configureAuthTestingModule(): void {
  TestBed.configureTestingModule({
    providers: [{ provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter }],
  });
}

describe('Auth', () => {
  beforeEach(() => {
    localStorage.clear();
    configureAuthTestingModule();
  });

  it('starts in anonymous mode with no current account', () => {
    const auth = TestBed.inject(Auth);
    expect(auth.mode()).toBe('anonymous');
    expect(auth.currentAccount()).toBeNull();
  });

  describe('signUp', () => {
    it('creates an account and enters account mode', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('new@example.com', 'hunter22');

      expect(auth.mode()).toBe('account');
      expect(auth.currentAccount()?.email).toBe('new@example.com');
    });

    it('never stores the plaintext password', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('new@example.com', 'hunter22');

      const account = auth.currentAccount();
      expect(account?.passwordHash).toBeTruthy();
      expect(account?.passwordHash).not.toBe('hunter22');
      expect(JSON.stringify(account)).not.toContain('hunter22');
    });

    it('rejects a duplicate email (case-insensitive)', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('taken@example.com', 'hunter22');
      auth.signOut();

      await expect(auth.signUp('Taken@Example.com', 'anything')).rejects.toThrow();
    });

    it('makes signed-up accounts findable by a fresh Auth instance (persists across sessions)', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('persisted@example.com', 'hunter22');
      auth.signOut();

      TestBed.resetTestingModule();
      configureAuthTestingModule();
      const secondAuth = TestBed.inject(Auth);
      await secondAuth.signIn('persisted@example.com', 'hunter22');

      expect(secondAuth.currentAccount()?.email).toBe('persisted@example.com');
    });
  });

  describe('signIn', () => {
    it('signs in with the correct password', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('sign-in@example.com', 'correct-horse');
      auth.signOut();

      await auth.signIn('sign-in@example.com', 'correct-horse');

      expect(auth.mode()).toBe('account');
      expect(auth.currentAccount()?.email).toBe('sign-in@example.com');
    });

    it('rejects an unknown email', async () => {
      const auth = TestBed.inject(Auth);
      await expect(auth.signIn('nobody@example.com', 'whatever')).rejects.toThrow();
    });

    it('rejects the wrong password', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('wrong-pw@example.com', 'correct-horse');
      auth.signOut();

      await expect(auth.signIn('wrong-pw@example.com', 'incorrect')).rejects.toThrow();
    });
  });

  describe('signOut', () => {
    it('returns to anonymous mode and clears the current account', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('out@example.com', 'hunter22');

      auth.signOut();

      expect(auth.mode()).toBe('anonymous');
      expect(auth.currentAccount()).toBeNull();
    });

    it('clears the previously signed-in account data out of the stores', async () => {
      const auth = TestBed.inject(Auth);
      const skillsStore = TestBed.inject(SkillsStore);
      await auth.signUp('leak-a@example.com', 'hunter22');
      skillsStore.add({ name: 'Spanish', color: '#059669', goal: null });
      expect(skillsStore.skills()).toHaveLength(1);

      auth.signOut();

      expect(skillsStore.skills()).toEqual([]);
    });
  });

  describe('enterGuestMode', () => {
    it('enters guest mode and seeds demo skills and sessions', () => {
      const auth = TestBed.inject(Auth);
      const skillsStore = TestBed.inject(SkillsStore);
      const sessionsStore = TestBed.inject(SessionsStore);

      auth.enterGuestMode();

      expect(auth.mode()).toBe('guest');
      expect(auth.currentAccount()).toBeNull();
      expect(skillsStore.skills()).toHaveLength(6);
      expect(sessionsStore.sessions()).toHaveLength(47);
    });
  });

  describe('resetPassword', () => {
    it('lets the account sign in with the new password afterwards', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('reset@example.com', 'old-password');
      auth.signOut();

      await auth.resetPassword('reset@example.com', 'new-password');
      await auth.signIn('reset@example.com', 'new-password');

      expect(auth.currentAccount()?.email).toBe('reset@example.com');
    });

    it('invalidates the old password', async () => {
      const auth = TestBed.inject(Auth);
      await auth.signUp('reset2@example.com', 'old-password');
      auth.signOut();

      await auth.resetPassword('reset2@example.com', 'new-password');

      await expect(auth.signIn('reset2@example.com', 'old-password')).rejects.toThrow();
    });

    it('rejects resetting an unknown email', async () => {
      const auth = TestBed.inject(Auth);
      await expect(auth.resetPassword('nobody@example.com', 'whatever')).rejects.toThrow();
    });
  });

  describe('account isolation on switch', () => {
    it('does not leak account A data into account B, and A data survives on disk', async () => {
      const auth = TestBed.inject(Auth);
      const skillsStore = TestBed.inject(SkillsStore);

      await auth.signUp('account-a@example.com', 'password-a');
      // No TestBed.tick() here: the persist effect has not necessarily flushed to
      // account A's storage yet. If Auth.signOut() didn't flush before swapping the
      // active adapter, this mutation could silently land in account B's storage
      // instead — see Auth.switchStorage.
      skillsStore.add({ name: 'Spanish', color: '#059669', goal: null });
      auth.signOut();

      await auth.signUp('account-b@example.com', 'password-b');
      expect(skillsStore.skills()).toEqual([]);
      auth.signOut();

      await auth.signIn('account-a@example.com', 'password-a');
      expect(skillsStore.skills()).toHaveLength(1);
      expect(skillsStore.skills()[0].name).toBe('Spanish');
    });
  });
});
