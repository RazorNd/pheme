import { afterRenderEffect, Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AssistantMessage } from '../assistant-message/assistant-message';
import { UserMessage } from '../user-message/user-message';
import type { Message } from '../../models/chat';

@Component({
  selector: 'ph-message-list',
  imports: [AssistantMessage, MatButtonModule, MatIconModule, UserMessage],
  template: `
    <main #messageScroller class="messages" aria-label="Current chat">
      @for (message of messages(); track message.id) {
        @switch (message.author) {
          @case ('user') {
            <ph-user-message [message]="message" />
          }
          @case ('assistant') {
            <ph-assistant-message [message]="message" />
          }
        }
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
  private lastRenderedMessageId: string | undefined;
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
        const messages = this.messages();
        const latestMessage = messages.at(-1);
        const hasNewLatestMessage = latestMessage?.id !== this.lastRenderedMessageId;
        const shouldRevealSentMessage = hasNewLatestMessage && latestMessage?.author === 'user';

        const anchor = this.latestMessageAnchor()?.nativeElement;

        this.lastRenderedMessageId = latestMessage?.id;

        if (!anchor || (!this.isAnchoredToLatest() && !shouldRevealSentMessage)) {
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
