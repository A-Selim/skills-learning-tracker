import { Component, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  tryAsGuest(): void {
    this.auth.enterGuestMode();
    this.router.navigateByUrl('/app/dashboard');
  }
}
