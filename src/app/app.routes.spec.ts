import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { importProvidersFrom } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import { Auth } from './core/services/auth';
import { APP_ICONS } from './core/icons';
import { STORAGE_ADAPTER } from './core/storage/storage-adapter';
import { DelegatingStorageAdapter } from './core/storage/delegating-adapter';

describe('app routes', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
        importProvidersFrom(LucideAngularModule.pick(APP_ICONS)),
      ],
    });
  });

  it('sets the page title for the landing route', async () => {
    await RouterTestingHarness.create('/');
    expect(TestBed.inject(Title).getTitle()).toContain('SkillTrack');
  });

  it('sets the page title for sign-in, sign-up, and reset-password', async () => {
    const title = TestBed.inject(Title);

    const harness = await RouterTestingHarness.create('/sign-in');
    expect(title.getTitle()).toBe('Sign In — SkillTrack');

    await harness.navigateByUrl('/sign-up');
    expect(title.getTitle()).toBe('Sign Up — SkillTrack');

    await harness.navigateByUrl('/reset-password');
    expect(title.getTitle()).toBe('Reset Password — SkillTrack');
  });

  it('redirects an anonymous visitor away from /app to sign-in', async () => {
    await RouterTestingHarness.create('/app/dashboard');
    expect(TestBed.inject(Router).url).toBe('/sign-in?returnUrl=%2Fapp%2Fdashboard');
  });

  it('allows a guest into /app and sets the dashboard title', async () => {
    const auth = TestBed.inject(Auth);
    auth.enterGuestMode();

    await RouterTestingHarness.create('/app/dashboard');

    expect(TestBed.inject(Router).url).toBe('/app/dashboard');
    expect(TestBed.inject(Title).getTitle()).toBe('Dashboard — SkillTrack');
  });

  it('redirects bare /app to /app/dashboard for a signed-in user', async () => {
    const auth = TestBed.inject(Auth);
    auth.enterGuestMode();

    await RouterTestingHarness.create('/app');

    expect(TestBed.inject(Router).url).toBe('/app/dashboard');
  });

  it('sets the sessions title and the skill-detail title', async () => {
    const auth = TestBed.inject(Auth);
    auth.enterGuestMode();
    const title = TestBed.inject(Title);

    const harness = await RouterTestingHarness.create('/app/sessions');
    expect(title.getTitle()).toBe('Sessions — SkillTrack');

    await harness.navigateByUrl('/app/skills/abc-123');
    expect(title.getTitle()).toBe('Skill — SkillTrack');
  });

  it('redirects an unknown path back to the landing page', async () => {
    await RouterTestingHarness.create('/this/does/not/exist');
    expect(TestBed.inject(Router).url).toBe('/');
  });
});
