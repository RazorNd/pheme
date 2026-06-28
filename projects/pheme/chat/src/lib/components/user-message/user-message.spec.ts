import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { UserMessage as UserMessageModel } from '../../models/chat';
import { UserMessage } from './user-message';

describe('UserMessage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserMessage],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders the pending status icon and label', () => {
    const fixture = createComponent({ status: 'pending' });

    expect(getIconText(fixture)).toBe('check');
    expect(getFooter(fixture).getAttribute('aria-label')).toBe('Sending');
  });

  it('renders the saved status icon and label', () => {
    const fixture = createComponent({ status: 'saved' });

    expect(getIconText(fixture)).toBe('done_all');
    expect(getFooter(fixture).getAttribute('aria-label')).toBe('Delivered');
  });

  it('renders the failed status icon and label', () => {
    const fixture = createComponent({ status: 'failed' });

    expect(getIconText(fixture)).toBe('error_outline');
    expect(getFooter(fixture).getAttribute('aria-label')).toBe('Failed to send');
  });
});

function createComponent(message: Pick<UserMessageModel, 'status'>): ComponentFixture<UserMessage> {
  const fixture = TestBed.createComponent(UserMessage);
  fixture.componentRef.setInput('message', {
    author: 'user',
    id: 'user-1',
    text: 'User message',
    ...message,
  } satisfies UserMessageModel);
  fixture.detectChanges();
  return fixture;
}

function getFooter(fixture: ComponentFixture<UserMessage>): HTMLElement {
  const footer = fixture.nativeElement.querySelector('mat-card-footer');

  if (!footer) {
    throw new Error('Expected user message status footer.');
  }

  return footer;
}

function getIconText(fixture: ComponentFixture<UserMessage>): string {
  const icon = fixture.nativeElement.querySelector('mat-icon');

  if (!icon) {
    throw new Error('Expected user message status icon.');
  }

  return icon.textContent.trim();
}
