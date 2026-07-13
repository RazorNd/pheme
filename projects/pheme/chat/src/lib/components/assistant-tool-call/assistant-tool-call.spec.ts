import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { AssistantToolCallBlock } from '@pheme-ai/chat';
import { AssistantToolCall } from './assistant-tool-call';

describe('AssistantToolCall', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AssistantToolCall] }).compileComponents();
  });

  afterEach(() => TestBed.resetTestingModule());

  it.each([
    ['running', 'sync', 'Tool Read: running'],
    ['completed', 'check_circle', 'Tool Read: completed successfully'],
    ['failed', 'error', 'Tool Read: failed'],
    ['cancelled', 'cancel', 'Tool Read: cancelled'],
  ] as const)('renders the %s status', (status, icon, ariaLabel) => {
    const fixture = createComponent(status);

    expect(fixture.nativeElement.textContent).toContain('Read');
    expect(fixture.nativeElement.querySelector('.tool-icon')?.textContent.trim()).toBe(
      'construction',
    );
    expect(fixture.nativeElement.querySelector('.status-icon')?.textContent.trim()).toBe(icon);
    expect(fixture.nativeElement.getAttribute('role')).toBe('status');
    expect(fixture.nativeElement.getAttribute('aria-label')).toBe(ariaLabel);
    expect(fixture.nativeElement.textContent).not.toContain('/secret/file.ts');
    expect(fixture.nativeElement.textContent).not.toContain('secret result');
  });
});

function createComponent(
  status: AssistantToolCallBlock['status'],
): ComponentFixture<AssistantToolCall> {
  const fixture = TestBed.createComponent(AssistantToolCall);
  fixture.componentRef.setInput('toolCall', {
    type: 'toolCall',
    toolCallId: 'call-1',
    name: 'Read',
    input: { filePath: '/secret/file.ts' },
    status,
    result: { content: 'secret result', isError: status === 'failed' },
  } satisfies AssistantToolCallBlock);
  fixture.detectChanges();
  return fixture;
}
