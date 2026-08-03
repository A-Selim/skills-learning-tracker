import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResetPassword } from './reset-password';
import { Auth } from '../../../core/services/auth';
import { STORAGE_ADAPTER } from '../../../core/storage/storage-adapter';
import { DelegatingStorageAdapter } from '../../../core/storage/delegating-adapter';

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

describe('ResetPassword', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
      ],
    });
  });

  it('has visible labels for email and new password', () => {
    const fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Email');
    expect(text).toContain('New password');
  });

  it('resets the password and shows a confirmation, without signing the user in', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('reset@example.com', 'old-password');
    auth.signOut();

    const fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();

    typeInto(
      fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement,
      'reset@example.com',
    );
    typeInto(
      fixture.nativeElement.querySelector('input[type="password"]') as HTMLInputElement,
      'new-password',
    );
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect((fixture.nativeElement.textContent as string).toLowerCase()).toContain(
        'password has been reset',
      );
    });
    expect(auth.mode()).toBe('anonymous');

    await auth.signIn('reset@example.com', 'new-password');
    expect(auth.currentAccount()?.email).toBe('reset@example.com');
  });

  it('shows an error for an unknown email', async () => {
    const fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();

    typeInto(
      fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement,
      'nobody@example.com',
    );
    typeInto(
      fixture.nativeElement.querySelector('input[type="password"]') as HTMLInputElement,
      'new-password',
    );
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect((fixture.nativeElement.textContent as string).toLowerCase()).toContain(
        'no account found',
      );
    });
  });
});
