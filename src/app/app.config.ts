import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideSessionAuth, sessionAuthInterceptor } from '@pheme-ai/auth';
import { provideChat } from '@pheme-ai/chat';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideChat({ apiBaseUrl: '/api' }),
    provideSessionAuth({
      apiBaseUrl: '/api',
      brandLogoUrl: '/branding/pheme-mark.svg',
      brandName: 'Pheme',
      storageKey: 'simple-chat.authenticated',
    }),
    provideHttpClient(withInterceptors([sessionAuthInterceptor])),
    provideRouter(routes, withInMemoryScrolling(), withComponentInputBinding()),
  ],
};
