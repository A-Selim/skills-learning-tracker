import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Landing } from './landing';
import { Auth } from '../../core/services/auth';
import { STORAGE_ADAPTER } from '../../core/storage/storage-adapter';
import { DelegatingStorageAdapter } from '../../core/storage/delegating-adapter';

describe('Landing', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
      ],
    });
  });

  it('renders the brand mark, value proposition, and dual CTAs', () => {
    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('SkillTrack');
    expect(fixture.nativeElement.querySelector('a[href="/sign-up"]')).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('button[data-testid="try-as-guest"]'),
    ).toBeTruthy();
  });

  it('entering guest mode seeds data and navigates to the dashboard', async () => {
    const auth = TestBed.inject(Auth);
    const router = TestBed.inject(Router);
    const guestSpy = vi.spyOn(auth, 'enterGuestMode');
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[data-testid="try-as-guest"]',
    ) as HTMLButtonElement;
    button.click();

    expect(guestSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith('/app/dashboard');
  });
});
