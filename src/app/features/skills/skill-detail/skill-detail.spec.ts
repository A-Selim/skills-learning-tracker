import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SkillDetail } from './skill-detail';
import { SkillsStore } from '../../../core/services/skills-store';
import { STORAGE_ADAPTER } from '../../../core/storage/storage-adapter';
import { MemoryAdapter } from '../../../core/storage/memory-adapter';

describe('SkillDetail', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: new MemoryAdapter() }],
    });
  });

  it('renders the skill name for a known id', () => {
    const skillsStore = TestBed.inject(SkillsStore);
    const skill = skillsStore.add({ name: 'Spanish', color: '#059669', goal: null });

    const fixture = TestBed.createComponent(SkillDetail);
    fixture.componentRef.setInput('id', skill.id);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Spanish');
  });

  it('shows a not-found message for an unknown id', () => {
    const fixture = TestBed.createComponent(SkillDetail);
    fixture.componentRef.setInput('id', 'missing');
    fixture.detectChanges();

    expect((fixture.nativeElement.textContent as string).toLowerCase()).toContain('not found');
  });
});
