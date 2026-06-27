import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SESSION_AUTH_CONFIG } from '../auth-config';
import { SessionAuthService } from './session-auth-service';

export const sessionAuthGuard: CanActivateFn = (_route, state) => {
  const authService = inject(SessionAuthService);

  if (authService.isAuthenticated()) {
    return true;
  }

  const config = inject(SESSION_AUTH_CONFIG);

  return inject(Router).createUrlTree(config.loginRoute, {
    queryParams: { returnUrl: state.url },
  });
};
