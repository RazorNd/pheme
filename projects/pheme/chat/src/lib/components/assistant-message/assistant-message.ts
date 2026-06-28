import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MarkdownContent } from '../markdown-content/markdown-content';
import type { AssistantMessage as AssistantMessageModel } from '../../models/chat';

@Component({
  selector: 'ph-assistant-message',
  imports: [MarkdownContent, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <mat-card [class.generating-message]="message().status === 'generating'" appearance="outlined">
      <mat-card-content
        [attr.aria-label]="message().status === 'generating' ? 'Assistant is generating' : null"
      >
        <ph-markdown-content [text]="message().text" />
      </mat-card-content>

      @if (message().status === 'generating') {
        <mat-card-footer>
          <mat-spinner diameter="32" aria-hidden="true" />
        </mat-card-footer>
      } @else if (message().status === 'failed') {
        <mat-card-footer
          class="message-status failed-status"
          aria-label="Assistant response failed"
        >
          <mat-icon aria-hidden="true">error_outline</mat-icon>
        </mat-card-footer>
      }
    </mat-card>
  `,
  styleUrl: './assistant-message.scss',
})
export class AssistantMessage {
  readonly message = input.required<AssistantMessageModel>();
}
