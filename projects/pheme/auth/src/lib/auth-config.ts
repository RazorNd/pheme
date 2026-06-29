import { makeEnvironmentProviders, InjectionToken, type EnvironmentProviders } from '@angular/core';

export interface SessionAuthConfig {
  apiBaseUrl: string;
  brandLogoUrl: string;
  brandName: string;
  csrfPath: string;
  loginPath: string;
  loginRoute: readonly string[];
  storageKey: string;
}

const defaultSessionAuthConfig: SessionAuthConfig = {
  apiBaseUrl: '/api',
  brandLogoUrl: '',
  brandName: '',
  csrfPath: '/csrf',
  loginPath: '/login',
  loginRoute: ['/login'],
  storageKey: 'pheme.authenticated',
};

export const SESSION_AUTH_CONFIG = new InjectionToken<SessionAuthConfig>('SESSION_AUTH_CONFIG', {
  providedIn: 'root',
  factory: () => defaultSessionAuthConfig,
});

export function provideSessionAuth(config: Partial<SessionAuthConfig> = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: SESSION_AUTH_CONFIG,
      useValue: { ...defaultSessionAuthConfig, ...config },
    },
  ]);
}
