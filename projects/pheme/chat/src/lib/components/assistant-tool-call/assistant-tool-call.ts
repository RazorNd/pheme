import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { AssistantToolCallBlock } from '../../models/chat';

@Component({
  selector: 'ph-assistant-tool-call',
  imports: [MatIconModule],
  host: {
    '[class]': '`status-${toolCall().status}`',
    '[attr.aria-label]': 'ariaLabel()',
    role: 'status',
  },
  template: `
    <mat-icon class="tool-icon" aria-hidden="true">construction</mat-icon>
    <span>{{ toolCall().name }}</span>
    <mat-icon class="status-icon" aria-hidden="true">{{ statusIcon() }}</mat-icon>
  `,
  styleUrl: './assistant-tool-call.scss',
})
export class AssistantToolCall {
  readonly toolCall = input.required<AssistantToolCallBlock>();

  protected readonly ariaLabel = computed(
    () => `Tool ${this.toolCall().name}: ${this.statusLabel()}`,
  );

  protected readonly statusIcon = computed(() => {
    switch (this.toolCall().status) {
      case 'running':
        return 'sync';
      case 'completed':
        return 'check_circle';
      case 'failed':
        return 'error';
      case 'cancelled':
        return 'cancel';
    }
  });

  private statusLabel(): string {
    switch (this.toolCall().status) {
      case 'running':
        return 'running';
      case 'completed':
        return 'completed successfully';
      case 'failed':
        return 'failed';
      case 'cancelled':
        return 'cancelled';
    }
  }
}
