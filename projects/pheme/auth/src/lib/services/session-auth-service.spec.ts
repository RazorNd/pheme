import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideSessionAuth } from '../auth-config';
import { SessionAuthService } from './session-auth-service';

describe('SessionAuthService', () => {
  let authService: SessionAuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideSessionAuth({ storageKey: 'simple-chat.authenticated' }),
      ],
    });

    authService = TestBed.inject(SessionAuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('starts unauthenticated when there is no persisted session flag', () => {
    expect(authService.isAuthenticated()).toBe(false);
  });

  it('starts authenticated when the session flag is persisted', () => {
    TestBed.resetTestingModule();
    localStorage.setItem('simple-chat.authenticated', 'true');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideSessionAuth({ storageKey: 'simple-chat.authenticated' }),
      ],
    });

    authService = TestBed.inject(SessionAuthService);
    http = TestBed.inject(HttpTestingController);

    expect(authService.isAuthenticated()).toBe(true);
  });

  it('requests CSRF before sending form login credentials', () => {
    const received: unknown[] = [];

    authService.login({ username: 'alice', password: 'secret' }).subscribe((value) => {
      received.push(value);
    });

    const csrfRequest = http.expectOne('/api/csrf');
    expect(csrfRequest.request.method).toBe('GET');
    csrfRequest.flush(null, { status: 204, statusText: 'No Content' });

    const loginRequest = http.expectOne('/api/login');
    expect(loginRequest.request.method).toBe('POST');
    expect(loginRequest.request.body.toString()).toBe('username=alice&password=secret');
    loginRequest.flush({ code: 'authenticated', message: 'Authenticated.' });

    expect(received).toEqual([undefined]);
    expect(authService.isAuthenticated()).toBe(true);
    expect(localStorage.getItem('simple-chat.authenticated')).toBe('true');
  });

  it('does not persist authentication when login fails', () => {
    const errors: unknown[] = [];

    authService.login({ username: 'alice', password: 'wrong' }).subscribe({
      error: (error: unknown) => errors.push(error),
    });

    http.expectOne('/api/csrf').flush(null, { status: 204, statusText: 'No Content' });
    http
      .expectOne('/api/login')
      .flush(
        { code: 'unauthorized', message: 'Bad credentials.' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(errors.length).toBe(1);
    expect(authService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('simple-chat.authenticated')).toBeNull();
  });

  it('clears the persisted session flag', () => {
    localStorage.setItem('simple-chat.authenticated', 'true');

    authService.clearSession();

    expect(authService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('simple-chat.authenticated')).toBeNull();
  });
});
