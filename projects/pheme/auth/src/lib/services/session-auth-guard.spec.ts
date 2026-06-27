import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { SessionAuthService } from './session-auth-service';
import { sessionAuthGuard } from './session-auth-guard';

describe('sessionAuthGuard', () => {
  const isAuthenticated = signal(false);

  beforeEach(() => {
    isAuthenticated.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: SessionAuthService,
          useValue: { isAuthenticated },
        },
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('allows authenticated users through', () => {
    isAuthenticated.set(true);

    const result = runGuard('/chats/chat-1');

    expect(result).toBe(true);
  });

  it('redirects anonymous users to login with a returnUrl', () => {
    const result = runGuard('/chats/chat-1') as UrlTree;

    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login?returnUrl=%2Fchats%2Fchat-1');
  });
});

function runGuard(url: string) {
  return TestBed.runInInjectionContext(() =>
    sessionAuthGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
}
