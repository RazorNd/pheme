import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import type { Message } from '../../models/chat';

@Component({
  selector: 'app-message-list',
  imports: [MatCardModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <main class="messages" aria-label="Current chat">
      @for (message of messages(); track $index) {
        <mat-card
          [class.user-message]="message.author === 'user'"
          [class.generating-message]="message.status === 'generating'"
          [appearance]="message.author === 'user' ? 'filled' : 'outlined'"
        >
          <mat-card-content
            [attr.aria-label]="message.status === 'generating' ? 'Assistant is generating' : null"
          >
            {{ message.text }}
          </mat-card-content>

          @if (message.status === 'generating') {
            <mat-card-footer>
              <mat-spinner diameter="32" aria-hidden="true" />
            </mat-card-footer>
          } @else if (message.author === 'assistant' && message.status === 'failed') {
            <mat-card-footer
              class="message-status failed-status"
              aria-label="Assistant response failed"
            >
              <mat-icon aria-hidden="true">error_outline</mat-icon>
            </mat-card-footer>
          }

          @if (message.author === 'user') {
            <mat-card-footer
              class="message-status user-message-status"
              [class.saved-status]="message.status === 'saved'"
              [class.failed-status]="message.status === 'failed'"
              [attr.aria-label]="
                message.status === 'saved'
                  ? 'Delivered'
                  : message.status === 'failed'
                    ? 'Failed to send'
                    : 'Sending'
              "
              aria-live="polite"
            >
              <mat-icon aria-hidden="true">
                {{
                  message.status === 'saved'
                    ? 'done_all'
                    : message.status === 'failed'
                      ? 'error_outline'
                      : 'check'
                }}
              </mat-icon>
            </mat-card-footer>
          }
        </mat-card>
      }
    </main>
  `,
  styleUrl: './message-list.scss',
})
export class MessageList {
  readonly messages = input.required<Message[]>();
}
