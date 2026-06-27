import { HttpErrorResponse } from '@angular/common/http';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SessionAuthService } from '../../services/session-auth-service';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  const authService = { login: vi.fn() };
  const router = { navigateByUrl: vi.fn() };
  const activatedRoute = {
    snapshot: {
      queryParamMap: {
        get: vi.fn(),
      },
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        { provide: SessionAuthService, useValue: authService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: activatedRoute },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.resetAllMocks();
    TestBed.resetTestingModule();
  });

  it('renders the login form with a disabled submit button initially', async () => {
    const { fixture, loader } = createComponent();
    const username = await getInput(loader, 'username');
    const password = await getInput(loader, 'password');
    const formFields = await loader.getAllHarnesses(MatFormFieldHarness);
    const submitButton = await getSubmitButton(loader);

    expect(fixture.nativeElement.textContent).toContain('Sign in');
    await expect(formFields[0].getLabel()).resolves.toBe('Username');
    await expect(formFields[1].getLabel()).resolves.toBe('Password');
    expect(await username.isRequired()).toBe(true);
    expect(await password.isRequired()).toBe(true);
    expect(await password.getType()).toBe('password');
    expect(await submitButton.isDisabled()).toBe(true);
  });

  it('submits credentials and navigates to the requested returnUrl', async () => {
    authService.login.mockReturnValue(of(undefined));
    activatedRoute.snapshot.queryParamMap.get.mockReturnValue('/chats/chat-1');
    const { loader } = createComponent();

    await fillInput(loader, 'username', 'alice');
    await fillInput(loader, 'password', 'secret');
    await (await getSubmitButton(loader)).click();

    expect(authService.login).toHaveBeenCalledOnce();
    expect(authService.login).toHaveBeenCalledWith({ username: 'alice', password: 'secret' });
    expect(router.navigateByUrl).toHaveBeenCalledOnce();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/chats/chat-1');
  });

  it('navigates home after login when there is no returnUrl', async () => {
    authService.login.mockReturnValue(of(undefined));
    activatedRoute.snapshot.queryParamMap.get.mockReturnValue(null);
    const { loader } = createComponent();

    await fillInput(loader, 'username', 'alice');
    await fillInput(loader, 'password', 'secret');
    await (await getSubmitButton(loader)).click();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('shows a generic error when login fails', async () => {
    authService.login.mockReturnValue(throwError(() => new Error('Network failed')));
    const { fixture, loader } = createComponent();

    await fillInput(loader, 'username', 'alice');
    await fillInput(loader, 'password', 'secret');
    await (await getSubmitButton(loader)).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Could not sign in. Check your connection and try again.',
    );
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('shows an invalid credentials error when login returns 403', async () => {
    authService.login.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            statusText: 'Forbidden',
          }),
      ),
    );
    const { fixture, loader } = createComponent();

    await fillInput(loader, 'username', 'alice');
    await fillInput(loader, 'password', 'wrong');
    await (await getSubmitButton(loader)).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Invalid username or password.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('does not submit invalid forms and marks controls as touched', async () => {
    const { fixture, loader } = createComponent();

    getForm(fixture).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const formFields = await loader.getAllHarnesses(MatFormFieldHarness);

    expect(authService.login).not.toHaveBeenCalled();
    await expect(formFields[0].getTextErrors()).resolves.toEqual(['Enter your username']);
    await expect(formFields[1].getTextErrors()).resolves.toEqual(['Enter your password']);
  });
});

function createComponent(): { fixture: ComponentFixture<LoginPage>; loader: HarnessLoader } {
  const fixture = TestBed.createComponent(LoginPage);
  fixture.detectChanges();
  return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
}

async function fillInput(loader: HarnessLoader, controlName: string, value: string): Promise<void> {
  const input = await getInput(loader, controlName);
  await input.setValue(value);
}

function getInput(loader: HarnessLoader, controlName: string): Promise<MatInputHarness> {
  return loader.getHarness(
    MatInputHarness.with({ selector: `[formControlName="${controlName}"]` }),
  );
}

function getSubmitButton(loader: HarnessLoader): Promise<MatButtonHarness> {
  return loader.getHarness(MatButtonHarness.with({ text: /Sign in/ }));
}

function getForm(fixture: ComponentFixture<LoginPage>): HTMLFormElement {
  return fixture.nativeElement.querySelector('form');
}
