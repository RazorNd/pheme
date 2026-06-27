import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { map, Observable, switchMap, tap } from 'rxjs';
import { SESSION_AUTH_CONFIG } from '../auth-config';

export interface LoginCredentials {
  username: string;
  password: string;
}

interface StatusResponse {
  code: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class SessionAuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(SESSION_AUTH_CONFIG);

  readonly isAuthenticated = signal(localStorage.getItem(this.config.storageKey) === 'true');

  login(credentials: LoginCredentials): Observable<void> {
    const body = new HttpParams()
      .set('username', credentials.username)
      .set('password', credentials.password);

    return this.http.get<void>(`${this.config.apiBaseUrl}${this.config.csrfPath}`).pipe(
      switchMap(() =>
        this.http.post<StatusResponse>(`${this.config.apiBaseUrl}${this.config.loginPath}`, body),
      ),
      tap(() => this.setAuthenticated(true)),
      map(() => undefined),
    );
  }

  clearSession(): void {
    this.setAuthenticated(false);
  }

  private setAuthenticated(authenticated: boolean): void {
    this.isAuthenticated.set(authenticated);

    if (authenticated) {
      localStorage.setItem(this.config.storageKey, 'true');
      return;
    }

    localStorage.removeItem(this.config.storageKey);
  }
}
