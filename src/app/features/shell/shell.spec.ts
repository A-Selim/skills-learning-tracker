import { TestBed } from '@angular/core/testing';
import { importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { beforeEach, describe, expect, it } from 'vitest';
import { Shell } from './shell';
import { Auth } from '../../core/services/auth';
import { APP_ICONS } from '../../core/icons';
import { STORAGE_ADAPTER } from '../../core/storage/storage-adapter';
import { DelegatingStorageAdapter } from '../../core/storage/delegating-adapter';

describe('Shell', () => {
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

  it('does not show a guest banner for an account user', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('shell@example.com', 'hunter22');

    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.guest-banner')).toBeFalsy();
  });

  it('shows a dismissible guest banner in guest mode', () => {
    const auth = TestBed.inject(Auth);
    auth.enterGuestMode();

    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();

    const banner = fixture.nativeElement.querySelector('.guest-banner');
    expect(banner).toBeTruthy();
    expect((banner.textContent as string).toLowerCase()).toContain('guest');

    const dismissButton = banner.querySelector('button') as HTMLButtonElement;
    dismissButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.guest-banner')).toBeFalsy();
  });
});
