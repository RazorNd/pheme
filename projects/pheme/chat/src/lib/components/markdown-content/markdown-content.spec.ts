import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarkdownContent } from './markdown-content';

describe('MarkdownContent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarkdownContent],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders markdown as HTML', () => {
    const fixture = createComponent('Hello **assistant**');

    expect(getMarkdownElement(fixture).querySelector('strong')?.textContent).toBe('assistant');
    expect(getText(fixture)).toContain('Hello assistant');
  });

  it('relies on Angular innerHTML sanitization for unsafe HTML', () => {
    const fixture = createComponent('<img src="x" onerror="alert(1)">');
    const image = getMarkdownElement(fixture).querySelector('img');

    expect(image).not.toBeNull();
    expect(image?.getAttribute('onerror')).toBeNull();
  });

  it('renders task list checkboxes as sanitized marker elements', () => {
    const fixture = createComponent('- [x] Done\n- [ ] Todo');
    const taskMarkers = getMarkdownElement(fixture).querySelectorAll('.markdown-task-marker');

    expect(taskMarkers).toHaveLength(2);
    expect(taskMarkers[0].classList.contains('markdown-task-marker-checked')).toBe(true);
    expect(taskMarkers[1].classList.contains('markdown-task-marker-checked')).toBe(false);
    expect(getMarkdownElement(fixture).querySelector('input')).toBeNull();
  });
});

function createComponent(text: string): ComponentFixture<MarkdownContent> {
  const fixture = TestBed.createComponent(MarkdownContent);
  fixture.componentRef.setInput('text', text);
  fixture.detectChanges();
  return fixture;
}

function getMarkdownElement(fixture: ComponentFixture<MarkdownContent>): HTMLElement {
  const element = fixture.nativeElement.querySelector('.markdown-content');

  if (!element) {
    throw new Error('Expected markdown content element.');
  }

  return element;
}

function getText(fixture: ComponentFixture<MarkdownContent>): string {
  return fixture.nativeElement.textContent;
}
