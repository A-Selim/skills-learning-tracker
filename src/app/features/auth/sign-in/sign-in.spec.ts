import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignIn } from './sign-in';
import { Auth } from '../../../core/services/auth';
import { STORAGE_ADAPTER } from '../../../core/storage/storage-adapter';
import { DelegatingStorageAdapter } from '../../../core/storage/delegating-adapter';

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function configureWithReturnUrl(returnUrl: string | null): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            queryParamMap: convertToParamMap(returnUrl ? { returnUrl } : {}),
          },
        },
      },
    ],
  });
}

describe('SignIn', () => {
  beforeEach(() => {
    localStorage.clear();
    configureWithReturnUrl(null);
  });

  it('has visible labels for email and password', () => {
    const fixture = TestBed.createComponent(SignIn);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Email');
    expect(text).toContain('Password');
  });

  it('signs in and navigates to /app/dashboard by default', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('sign-in@example.com', 'hunter22');
    auth.signOut();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SignIn);
    fixture.detectChanges();

    typeInto(
      fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement,
      'sign-in@example.com',
    );
    typeInto(
      fixture.nativeElement.querySelector('input[type="password"]') as HTMLInputElement,
      'hunter22',
    );
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/app/dashboard'));
  });

  it('navigates to the returnUrl when one was provided', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('deep-link@example.com', 'hunter22');
    auth.signOut();
    TestBed.resetTestingModule();
    configureWithReturnUrl('/app/skills/abc-123');

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SignIn);
    fixture.detectChanges();

    typeInto(
      fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement,
      'deep-link@example.com',
    );
    typeInto(
      fixture.nativeElement.querySelector('input[type="password"]') as HTMLInputElement,
      'hunter22',
    );
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/app/skills/abc-123'));
  });

  it('shows an error message for a wrong password', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('wrong-pw@example.com', 'correct-horse');
    auth.signOut();

    const fixture = TestBed.createComponent(SignIn);
    fixture.detectChanges();

    typeInto(
      fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement,
      'wrong-pw@example.com',
    );
    typeInto(
      fixture.nativeElement.querySelector('input[type="password"]') as HTMLInputElement,
      'incorrect',
    );
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect((fixture.nativeElement.textContent as string).toLowerCase()).toContain('incorrect');
    });
  });
});
