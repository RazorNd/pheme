import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SESSION_AUTH_CONFIG } from '../auth-config';
import { SessionAuthService } from './session-auth-service';

export const sessionAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(SessionAuthService);
  const config = inject(SESSION_AUTH_CONFIG);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        request.url.startsWith(`${config.apiBaseUrl}/`) &&
        !request.url.endsWith(config.loginPath)
      ) {
        authService.clearSession();
        void router.navigate(config.loginRoute);
      }

      return throwError(() => error);
    }),
  );
};
