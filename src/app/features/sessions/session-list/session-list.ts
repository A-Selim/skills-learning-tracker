import { Component, inject } from '@angular/core';
import { SessionsStore } from '../../../core/services/sessions-store';

// Minimal placeholder — Phase 5 replaces this with the full session list UI (filters,
// edit/delete, "View all" destination from the dashboard). Just enough here for the
// guarded /app/sessions route to have real, reachable content.
@Component({
  selector: 'app-session-list',
  templateUrl: './session-list.html',
})
export class SessionList {
  protected readonly sessionsStore = inject(SessionsStore);
}
