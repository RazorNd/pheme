import { afterRenderEffect, Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import type { Message } from '../../models/chat';

@Component({
  selector: 'ph-message-list',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <main #messageScroller class="messages" aria-label="Current chat">
      @for (message of messages(); track message.id) {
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

      <div #latestMessageAnchor class="latest-message-anchor" aria-hidden="true"></div>
    </main>

    @if (!isAnchoredToLatest()) {
      <button
        mat-mini-fab
        type="button"
        class="scroll-to-latest"
        aria-label="Scroll to latest message"
        (click)="scrollToLatest()"
      >
        <mat-icon aria-hidden="true">keyboard_arrow_down</mat-icon>
      </button>
    }
  `,
  styleUrl: './message-list.scss',
})
export class MessageList {
  readonly messages = input.required<Message[]>();

  private readonly messageScroller = viewChild<ElementRef<HTMLElement>>('messageScroller');
  private readonly latestMessageAnchor = viewChild<ElementRef<HTMLElement>>('latestMessageAnchor');
  protected readonly isAnchoredToLatest = signal(true);

  constructor() {
    afterRenderEffect((onCleanup) => {
      const scroller = this.messageScroller()?.nativeElement;
      const anchor = this.latestMessageAnchor()?.nativeElement;

      if (!scroller || !anchor) {
        return;
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          this.isAnchoredToLatest.set(entry.isIntersecting);
        },
        {
          root: scroller,
          threshold: 1,
        },
      );

      observer.observe(anchor);
      onCleanup(() => observer.disconnect());
    });

    afterRenderEffect({
      write: () => {
        this.messages();

        const anchor = this.latestMessageAnchor()?.nativeElement;

        if (!anchor || !this.isAnchoredToLatest()) {
          return;
        }

        anchor.scrollIntoView({ block: 'end' });
      },
    });
  }

  protected scrollToLatest(): void {
    this.latestMessageAnchor()?.nativeElement.scrollIntoView({
      block: 'end',
      behavior: 'smooth',
    });
  }
}
