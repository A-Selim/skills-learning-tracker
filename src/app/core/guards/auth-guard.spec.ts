import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { authGuard } from './auth-guard';
import { Auth } from '../services/auth';
import { STORAGE_ADAPTER } from '../storage/storage-adapter';
import { DelegatingStorageAdapter } from '../storage/delegating-adapter';

function runGuard(url: string): boolean | UrlTree {
  const snapshot = { url: [] } as unknown as ActivatedRouteSnapshot;
  const state = { url } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => authGuard(snapshot, state)) as boolean | UrlTree;
}

describe('authGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
      ],
    });
  });

  it('allows navigation in guest mode', () => {
    const auth = TestBed.inject(Auth);
    auth.enterGuestMode();

    expect(runGuard('/app/dashboard')).toBe(true);
  });

  it('allows navigation in account mode', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('guard@example.com', 'hunter22');

    expect(runGuard('/app/dashboard')).toBe(true);
  });

  it('redirects to /sign-in with a returnUrl when anonymous', () => {
    const router = TestBed.inject(Router);
    const result = runGuard('/app/skills/abc-123');

    expect(result).not.toBe(true);
    const tree = result as UrlTree;
    expect(router.serializeUrl(tree)).toBe('/sign-in?returnUrl=%2Fapp%2Fskills%2Fabc-123');
  });

  it('round trip: signing in after a blocked deep link returns the user to it', async () => {
    const router = TestBed.inject(Router);
    const auth = TestBed.inject(Auth);
    await auth.signUp('roundtrip@example.com', 'hunter22');
    auth.signOut();

    const blocked = runGuard('/app/skills/abc-123') as UrlTree;
    const returnUrl = new URL(
      router.serializeUrl(blocked),
      'https://example.test',
    ).searchParams.get('returnUrl');
    expect(returnUrl).toBe('/app/skills/abc-123');

    await auth.signIn('roundtrip@example.com', 'hunter22');
    expect(returnUrl && runGuard(returnUrl)).toBe(true);
  });
});
