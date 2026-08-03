import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { Auth } from '../services/auth';

/**
 * Allows navigation once the user is in guest or account mode; otherwise redirects to
 * sign-in, carrying the originally requested URL as `returnUrl` so sign-in can send the
 * user back where they meant to go.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.mode() === 'account' || auth.mode() === 'guest') return true;

  return router.createUrlTree(['/sign-in'], { queryParams: { returnUrl: state.url } });
};
