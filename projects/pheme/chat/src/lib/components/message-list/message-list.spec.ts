import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { Message } from '@pheme-ai/chat';
import { MessageList } from '@pheme-ai/chat';

const originalIntersectionObserver = window.IntersectionObserver;
const originalScrollIntoView = window.HTMLElement.prototype.scrollIntoView;

describe('MessageList', () => {
  beforeEach(async () => {
    mockBrowserLayoutApis();

    await TestBed.configureTestingModule({
      imports: [MessageList],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    restoreBrowserLayoutApis();
    TestBed.resetTestingModule();
  });

  it('renders user messages with the user message component', () => {
    const fixture = createComponent([
      {
        author: 'user',
        id: 'user-1',
        status: 'saved',
        text: 'User message',
      },
    ]);

    expect(getUserMessages(fixture)).toHaveLength(1);
    expect(getAssistantMessages(fixture)).toHaveLength(0);
    expect(getText(fixture)).toContain('User message');
  });

  it('renders assistant messages with the assistant message component', () => {
    const fixture = createComponent([
      {
        author: 'assistant',
        id: 'assistant-1',
        status: 'complete',
        content: [{ type: 'text', text: 'Assistant message' }],
      },
    ]);

    expect(getUserMessages(fixture)).toHaveLength(0);
    expect(getAssistantMessages(fixture)).toHaveLength(1);
    expect(getText(fixture)).toContain('Assistant message');
  });

  it('renders mixed messages with matching message components', () => {
    const fixture = createComponent([
      {
        author: 'user',
        id: 'user-1',
        status: 'saved',
        text: 'User message',
      },
      {
        author: 'assistant',
        id: 'assistant-1',
        status: 'generating',
        content: [{ type: 'text', text: 'Assistant message' }],
      },
    ]);

    expect(getUserMessages(fixture)).toHaveLength(1);
    expect(getAssistantMessages(fixture)).toHaveLength(1);
  });

  it('scrolls to a newly sent user message even when not anchored to latest', () => {
    const fixture = createComponent([
      {
        author: 'assistant',
        id: 'assistant-1',
        status: 'complete',
        content: [{ type: 'text', text: 'Existing message' }],
      },
    ]);
    const scrollIntoView = vi.mocked(window.HTMLElement.prototype.scrollIntoView);

    scrollIntoView.mockClear();
    fixture.componentInstance['isAnchoredToLatest'].set(false);
    fixture.componentRef.setInput('messages', [
      {
        author: 'assistant',
        id: 'assistant-1',
        status: 'complete',
        content: [{ type: 'text', text: 'Existing message' }],
      },
      {
        author: 'user',
        id: 'pending-user-1',
        status: 'pending',
        text: 'New message',
      },
    ] satisfies Message[]);
    fixture.detectChanges();

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'end' });
  });
});

function createComponent(messages: Message[]): ComponentFixture<MessageList> {
  const fixture = TestBed.createComponent(MessageList);
  fixture.componentRef.setInput('messages', messages);
  fixture.detectChanges();
  return fixture;
}

function getText(fixture: ComponentFixture<MessageList>): string {
  return fixture.nativeElement.textContent;
}

function getUserMessages(fixture: ComponentFixture<MessageList>): NodeListOf<HTMLElement> {
  return fixture.nativeElement.querySelectorAll('ph-user-message');
}

function getAssistantMessages(fixture: ComponentFixture<MessageList>): NodeListOf<HTMLElement> {
  return fixture.nativeElement.querySelectorAll('ph-assistant-message');
}

function mockBrowserLayoutApis(): void {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '';
    readonly scrollMargin = '';
    readonly thresholds = [];

    disconnect = vi.fn();
    observe = vi.fn();
    takeRecords = vi.fn(() => []);
    unobserve = vi.fn();
  }

  window.IntersectionObserver = MockIntersectionObserver;

  window.HTMLElement.prototype.scrollIntoView = vi.fn();
}

function restoreBrowserLayoutApis(): void {
  if (originalIntersectionObserver) {
    window.IntersectionObserver = originalIntersectionObserver;
  } else {
    Reflect.deleteProperty(window, 'IntersectionObserver');
  }

  window.HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
}
