import { Component, computed, inject, input } from '@angular/core';
import { SkillsStore } from '../../../core/services/skills-store';

// Minimal placeholder — Phase 8 replaces this with the full skill detail view (stats,
// goal pace, skill-filtered heatmap, session history). Just enough here for the
// /app/skills/:id route to bind its id input and resolve a real skill.
@Component({
  selector: 'app-skill-detail',
  templateUrl: './skill-detail.html',
})
export class SkillDetail {
  private readonly skillsStore = inject(SkillsStore);

  readonly id = input.required<string>();
  readonly skill = computed(() => this.skillsStore.byId(this.id())());
}
