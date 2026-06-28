import { Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import type { UserMessage as UserMessageModel } from '../../models/chat';

@Component({
  selector: 'ph-user-message',
  imports: [MatCardModule, MatIconModule],
  template: `
    <mat-card appearance="filled">
      <mat-card-content>
        {{ message().text }}
      </mat-card-content>

      <mat-card-footer
        class="message-status user-message-status"
        [class.saved-status]="message().status === 'saved'"
        [class.failed-status]="message().status === 'failed'"
        [attr.aria-label]="statusLabel()"
        aria-live="polite"
      >
        <mat-icon aria-hidden="true">{{ statusIcon() }}</mat-icon>
      </mat-card-footer>
    </mat-card>
  `,
  styleUrl: './user-message.scss',
})
export class UserMessage {
  readonly message = input.required<UserMessageModel>();

  protected readonly statusLabel = computed(() => {
    switch (this.message().status) {
      case 'saved':
        return 'Delivered';
      case 'failed':
        return 'Failed to send';
      case 'pending':
        return 'Sending';
    }
  });

  protected readonly statusIcon = computed(() => {
    switch (this.message().status) {
      case 'saved':
        return 'done_all';
      case 'failed':
        return 'error_outline';
      case 'pending':
        return 'check';
    }
  });
}
