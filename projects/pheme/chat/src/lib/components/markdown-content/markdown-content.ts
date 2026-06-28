import { Component, computed, input, ViewEncapsulation } from '@angular/core';
import { marked, Renderer } from 'marked';

const markdownRenderer = new Renderer();

markdownRenderer.checkbox = ({ checked }) =>
  checked
    ? '<span class="markdown-task-marker markdown-task-marker-checked" aria-hidden="true"></span>'
    : '<span class="markdown-task-marker" aria-hidden="true"></span>';

@Component({
  selector: 'ph-markdown-content',
  template: `<div class="markdown-content" [innerHTML]="html()"></div>`,
  styleUrl: './markdown-content.scss',
  encapsulation: ViewEncapsulation.None,
})
export class MarkdownContent {
  readonly text = input.required<string>();

  protected readonly html = computed(() => renderMarkdown(this.text()));
}

function renderMarkdown(text: string): string {
  return marked.parse(text, { async: false, renderer: markdownRenderer });
}
