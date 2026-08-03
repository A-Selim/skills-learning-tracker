import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SessionList } from './session-list';
import { STORAGE_ADAPTER } from '../../../core/storage/storage-adapter';
import { MemoryAdapter } from '../../../core/storage/memory-adapter';

describe('SessionList', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: STORAGE_ADAPTER, useValue: new MemoryAdapter() }],
    });
  });

  it('renders a Sessions heading', () => {
    const fixture = TestBed.createComponent(SessionList);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Sessions');
  });
});
