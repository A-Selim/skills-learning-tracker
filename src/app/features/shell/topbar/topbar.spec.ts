import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { importProvidersFrom } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Topbar } from './topbar';
import { Auth } from '../../../core/services/auth';
import { APP_ICONS } from '../../../core/icons';
import { STORAGE_ADAPTER } from '../../../core/storage/storage-adapter';
import { DelegatingStorageAdapter } from '../../../core/storage/delegating-adapter';

describe('Topbar', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
        importProvidersFrom(LucideAngularModule.pick(APP_ICONS)),
      ],
    });
  });

  it('renders the brand and a nav landmark', () => {
    const fixture = TestBed.createComponent(Topbar);
    fixture.detectChanges();

    expect((fixture.nativeElement.textContent as string)).toContain('SkillTrack');
    expect(fixture.nativeElement.querySelector('nav')).toBeTruthy();
  });

  it('signing out through the menu clears auth and navigates home', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('menu@example.com', 'hunter22');
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Topbar);
    fixture.detectChanges();

    (fixture.componentInstance as Topbar).signOut();

    expect(auth.mode()).toBe('anonymous');
    expect(navigateSpy).toHaveBeenCalledWith('/');
  });
});
