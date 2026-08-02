import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { DelegatingStorageAdapter } from './core/storage/delegating-adapter';
import { STORAGE_ADAPTER } from './core/storage/storage-adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: STORAGE_ADAPTER, useExisting: DelegatingStorageAdapter },
  ],
};
