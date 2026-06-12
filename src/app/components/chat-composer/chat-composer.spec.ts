import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChatComposer } from './chat-composer';

const originalMatchMedia = window.matchMedia;

describe('ChatComposer', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatComposer],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();

    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
      return;
    }

    delete (window as Partial<Window>).matchMedia;
  });

  it('sends the message when Enter is pressed on desktop', () => {
    mockDesktopInput(true);
    const fixture = createComponent();
    const messages = collectMessages(fixture);

    setDraft(fixture, 'Hello desktop');
    const event = pressEnter(fixture);

    expect(messages).toEqual(['Hello desktop']);
    expect(event.defaultPrevented).toBe(true);
  });

  it('keeps Shift+Enter available for multiline messages on desktop', () => {
    mockDesktopInput(true);
    const fixture = createComponent();
    const messages = collectMessages(fixture);

    setDraft(fixture, 'Hello desktop');
    const event = pressEnter(fixture, { shiftKey: true });

    expect(messages).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('keeps Enter available for multiline messages on mobile', () => {
    mockDesktopInput(false);
    const fixture = createComponent();
    const messages = collectMessages(fixture);

    setDraft(fixture, 'Hello mobile');
    const event = pressEnter(fixture);

    expect(messages).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('still sends mobile messages with the send button', () => {
    mockDesktopInput(false);
    const fixture = createComponent();
    const messages = collectMessages(fixture);

    setDraft(fixture, 'Hello button');
    getSendButton(fixture).click();

    expect(messages).toEqual(['Hello button']);
  });
});

function createComponent(): ComponentFixture<ChatComposer> {
  const fixture = TestBed.createComponent(ChatComposer);
  fixture.detectChanges();
  return fixture;
}

function collectMessages(fixture: ComponentFixture<ChatComposer>): string[] {
  const messages: string[] = [];
  fixture.componentInstance.messageSent.subscribe((message) => messages.push(message));
  return messages;
}

function setDraft(fixture: ComponentFixture<ChatComposer>, text: string): void {
  const textarea = getTextarea(fixture);
  textarea.value = text;
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
}

function pressEnter(
  fixture: ComponentFixture<ChatComposer>,
  init: Pick<KeyboardEventInit, 'shiftKey'> = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    key: 'Enter',
    ...init,
  });
  getTextarea(fixture).dispatchEvent(event);
  fixture.detectChanges();
  return event;
}

function getTextarea(fixture: ComponentFixture<ChatComposer>): HTMLTextAreaElement {
  return fixture.nativeElement.querySelector('textarea');
}

function getSendButton(fixture: ComponentFixture<ChatComposer>): HTMLButtonElement {
  return fixture.nativeElement.querySelector('button[type="submit"]');
}

function mockDesktopInput(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string): MediaQueryList => {
      return {
        matches,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(() => false),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      };
    }),
  });
}
