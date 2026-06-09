import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ChatComposer } from '../../components/chat-composer/chat-composer';
import { MessageList } from '../../components/message-list/message-list';
import { ChatStore } from '../../services/chat-store';

@Component({
  selector: 'app-chat-page',
  imports: [ChatComposer, MessageList],
  template: `
    @if (chat(); as currentChat) {
      <section class="chat" [attr.aria-label]="currentChat.title">
        <app-message-list [messages]="currentChat.messages" />

        <app-chat-composer (messageSent)="sendMessage($event)" />
      </section>
    }
  `,
  styleUrl: './chat-page.scss',
})
export class ChatPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly chatStore = inject(ChatStore);

  protected readonly chatId = toSignal(
    this.route.paramMap.pipe(
      map((params) => Number(params.get('chatId'))),
      map((chatId) => (Number.isInteger(chatId) ? chatId : null)),
    ),
    { initialValue: null },
  );
  protected readonly chat = computed(() => {
    const chatId = this.chatId();

    return chatId === null ? undefined : this.chatStore.chatById(chatId);
  });

  constructor() {
    effect(() => {
      if (this.chatId() !== null && !this.chat()) {
        void this.router.navigateByUrl('/404', { replaceUrl: true });
      }
    });
  }

  protected sendMessage(text: string): void {
    const chatId = this.chatId();

    if (chatId === null) {
      return;
    }

    this.chatStore.sendMessage(chatId, text);
  }
}
