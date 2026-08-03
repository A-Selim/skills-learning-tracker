import { Component, inject } from '@angular/core';
import { SkillsStore } from '../../core/services/skills-store';

// Minimal placeholder — Phase 6 replaces this with the bento dashboard grid, progress
// rings, and streak badges. Only enough here to give the guarded /app/dashboard route
// real, reachable content for the auth guard and guest-mode E2E flow to exercise.
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  protected readonly skillsStore = inject(SkillsStore);
}
