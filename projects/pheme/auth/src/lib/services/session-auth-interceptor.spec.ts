import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SessionAuthService } from './session-auth-service';
import { sessionAuthInterceptor } from './session-auth-interceptor';

describe('sessionAuthInterceptor', () => {
  const authService = { clearSession: vi.fn() };
  const router = { navigate: vi.fn() };

  let httpClient: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionAuthInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionAuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.resetAllMocks();
    TestBed.resetTestingModule();
  });

  it('clears the session and redirects to login on protected API 401 responses', () => {
    const errors: unknown[] = [];

    httpClient.get('/api/chats').subscribe({ error: (error: unknown) => errors.push(error) });

    http
      .expectOne('/api/chats')
      .flush(
        { code: 'unauthorized', message: 'Authentication required.' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(errors.length).toBe(1);
    expect(authService.clearSession).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('does not redirect when the login request itself returns 401', () => {
    const errors: unknown[] = [];

    httpClient
      .post('/api/login', null)
      .subscribe({ error: (error: unknown) => errors.push(error) });

    http
      .expectOne('/api/login')
      .flush(
        { code: 'unauthorized', message: 'Bad credentials.' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(errors.length).toBe(1);
    expect(authService.clearSession).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
