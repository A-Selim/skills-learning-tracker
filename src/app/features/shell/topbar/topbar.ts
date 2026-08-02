import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-topbar',
  imports: [RouterLink, MatButtonModule, MatMenuModule, MatToolbarModule, LucideAngularModule],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly mode = this.auth.mode;
  readonly currentAccount = this.auth.currentAccount;

  signOut(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/');
  }
}
