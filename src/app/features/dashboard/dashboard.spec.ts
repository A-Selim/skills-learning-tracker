import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Dashboard } from './dashboard';
import { STORAGE_ADAPTER } from '../../core/storage/storage-adapter';
import { MemoryAdapter } from '../../core/storage/memory-adapter';

describe('Dashboard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: new MemoryAdapter() }],
    });
  });

  it('renders a Dashboard heading', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Dashboard');
  });
});
