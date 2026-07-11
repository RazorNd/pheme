import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { AssistantMessage as AssistantMessageModel } from '../../models/chat';
import { AssistantMessage } from './assistant-message';

describe('AssistantMessage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistantMessage],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders a loader while the assistant response is generating', () => {
    const fixture = createComponent({ status: 'generating', content: [] });

    expect(getSpinner(fixture)).not.toBeNull();
    expect(getFooter(fixture)?.getAttribute('aria-label')).toBeNull();
    expect(getIconText(fixture)).toBeNull();
  });

  it('renders the failed status icon when the assistant response fails', () => {
    const fixture = createComponent({
      status: 'failed',
      content: [{ type: 'text', text: 'Failed response' }],
    });

    expect(getSpinner(fixture)).toBeNull();
    expect(getFooter(fixture)?.getAttribute('aria-label')).toBe('Assistant response failed');
    expect(getIconText(fixture)).toBe('error_outline');
  });

  it('does not render a loader or status icon when complete', () => {
    const fixture = createComponent({
      status: 'complete',
      content: [{ type: 'text', text: 'Complete response' }],
    });

    expect(getText(fixture)).toContain('Complete response');
    expect(getSpinner(fixture)).toBeNull();
    expect(getFooter(fixture)).toBeNull();
    expect(getIconText(fixture)).toBeNull();
  });

  it('renders text and tool calls in content order without tool details', () => {
    const fixture = createComponent({
      status: 'complete',
      content: [
        { type: 'text', text: 'Before tool' },
        {
          type: 'toolCall',
          toolCallId: 'call-1',
          name: 'Read',
          input: { filePath: '/secret/file.ts' },
          status: 'completed',
          result: { content: 'secret result', isError: false },
        },
        { type: 'text', text: 'After tool' },
      ],
    });
    const text = getText(fixture);

    expect(text.indexOf('Before tool')).toBeLessThan(text.indexOf('Read'));
    expect(text.indexOf('Read')).toBeLessThan(text.indexOf('After tool'));
    expect(text).not.toContain('/secret/file.ts');
    expect(text).not.toContain('secret result');
  });
});

function createComponent(
  message: Pick<AssistantMessageModel, 'content' | 'status'>,
): ComponentFixture<AssistantMessage> {
  const fixture = TestBed.createComponent(AssistantMessage);
  fixture.componentRef.setInput('message', {
    author: 'assistant',
    id: 'assistant-1',
    ...message,
  } satisfies AssistantMessageModel);
  fixture.detectChanges();
  return fixture;
}

function getText(fixture: ComponentFixture<AssistantMessage>): string {
  return fixture.nativeElement.textContent;
}

function getFooter(fixture: ComponentFixture<AssistantMessage>): HTMLElement | null {
  return fixture.nativeElement.querySelector('mat-card-footer');
}

function getSpinner(fixture: ComponentFixture<AssistantMessage>): HTMLElement | null {
  return fixture.nativeElement.querySelector('mat-spinner');
}

function getIconText(fixture: ComponentFixture<AssistantMessage>): string | null {
  const icon = fixture.nativeElement.querySelector('mat-icon');
  return icon?.textContent.trim() ?? null;
}
