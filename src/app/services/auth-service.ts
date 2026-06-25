import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { map, Observable, switchMap, tap } from 'rxjs';

interface LoginCredentials {
  username: string;
  password: string;
}

interface StatusResponse {
  code: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storageKey = 'simple-chat.authenticated';

  readonly isAuthenticated = signal(localStorage.getItem(this.storageKey) === 'true');

  login(credentials: LoginCredentials): Observable<void> {
    const body = new HttpParams()
      .set('username', credentials.username)
      .set('password', credentials.password);

    return this.http.get<void>('/api/csrf').pipe(
      switchMap(() => this.http.post<StatusResponse>('/api/login', body)),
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
      localStorage.setItem(this.storageKey, 'true');
      return;
    }

    localStorage.removeItem(this.storageKey);
  }
}
