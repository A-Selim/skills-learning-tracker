import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
    title: 'SkillTrack — See every hour you’ve invested',
  },
  {
    path: 'sign-in',
    loadComponent: () => import('./features/auth/sign-in/sign-in').then((m) => m.SignIn),
    title: 'Sign In — SkillTrack',
  },
  {
    path: 'sign-up',
    loadComponent: () => import('./features/auth/sign-up/sign-up').then((m) => m.SignUp),
    title: 'Sign Up — SkillTrack',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword),
    title: 'Reset Password — SkillTrack',
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
        title: 'Dashboard — SkillTrack',
      },
      {
        path: 'skills/:id',
        loadComponent: () =>
          import('./features/skills/skill-detail/skill-detail').then((m) => m.SkillDetail),
        title: 'Skill — SkillTrack',
      },
      {
        path: 'sessions',
        loadComponent: () =>
          import('./features/sessions/session-list/session-list').then((m) => m.SessionList),
        title: 'Sessions — SkillTrack',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
