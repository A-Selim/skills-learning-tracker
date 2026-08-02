import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Auth } from '../../core/services/auth';
import { Topbar } from './topbar/topbar';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, Topbar],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly auth = inject(Auth);

  readonly isGuest = this.auth.mode;
  readonly bannerDismissed = signal(false);

  dismissBanner(): void {
    this.bannerDismissed.set(true);
  }
}
