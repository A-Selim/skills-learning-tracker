import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignUp } from './sign-up';
import { Auth } from '../../../core/services/auth';
import { STORAGE_ADAPTER } from '../../../core/storage/storage-adapter';
import { DelegatingStorageAdapter } from '../../../core/storage/delegating-adapter';

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

describe('SignUp', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
      ],
    });
  });

  it('has visible labels for email and password', () => {
    const fixture = TestBed.createComponent(SignUp);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Email');
    expect(text).toContain('Password');
  });

  it('shows a validation error and does not submit when the form is empty', async () => {
    const auth = TestBed.inject(Auth);
    const signUpSpy = vi.spyOn(auth, 'signUp');
    const fixture = TestBed.createComponent(SignUp);
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    expect(signUpSpy).not.toHaveBeenCalled();
    expect((fixture.nativeElement.textContent as string).toLowerCase()).toContain('required');
  });

  it('wires the email input to its error via aria-describedby', () => {
    const fixture = TestBed.createComponent(SignUp);
    fixture.detectChanges();

    const emailInput = fixture.nativeElement.querySelector(
      'input[type="email"]',
    ) as HTMLInputElement;
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    const describedBy = emailInput.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const describedByIds = (describedBy as string).split(' ');
    const referencedText = describedByIds
      .map((id) => fixture.nativeElement.querySelector(`#${id}`)?.textContent ?? '')
      .join(' ')
      .toLowerCase();
    expect(referencedText).toContain('required');
  });

  it('signs up and navigates to the dashboard on success', async () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SignUp);
    fixture.detectChanges();

    const emailInput = fixture.nativeElement.querySelector(
      'input[type="email"]',
    ) as HTMLInputElement;
    const passwordInput = fixture.nativeElement.querySelector(
      'input[type="password"]',
    ) as HTMLInputElement;
    typeInto(emailInput, 'new@example.com');
    typeInto(passwordInput, 'hunter22');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => expect(navigateSpy).toHaveBeenCalledWith('/app/dashboard'));
  });

  it('surfaces a duplicate-email rejection as a visible error message', async () => {
    const auth = TestBed.inject(Auth);
    await auth.signUp('taken@example.com', 'hunter22');
    auth.signOut();

    const fixture = TestBed.createComponent(SignUp);
    fixture.detectChanges();

    const emailInput = fixture.nativeElement.querySelector(
      'input[type="email"]',
    ) as HTMLInputElement;
    const passwordInput = fixture.nativeElement.querySelector(
      'input[type="password"]',
    ) as HTMLInputElement;
    typeInto(emailInput, 'taken@example.com');
    typeInto(passwordInput, 'hunter22');
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect((fixture.nativeElement.textContent as string).toLowerCase()).toContain(
        'already exists',
      );
    });
  });
});
