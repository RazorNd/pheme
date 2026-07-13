import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ChatComposer } from '../../components/chat-composer/chat-composer';
import { MessageList } from '../../components/message-list/message-list';
import { ChatStore } from '../../services/chat-store';

@Component({
  selector: 'ph-chat-page',
  imports: [ChatComposer, MessageList],
  template: `
    <section class="chat">
      <ph-message-list [messages]="messages.value()" />

      <ph-chat-composer (messageSent)="sendMessage($event)" />
    </section>
  `,
  styleUrl: './chat-page.scss',
})
export class ChatPage {
  private readonly chatStore = inject(ChatStore);

  protected readonly chatId = input.required<string>();

  readonly messages = rxResource({
    defaultValue: [],
    params: () => ({ chatId: this.chatId() }),
    stream: ({ params }) => this.chatStore.loadMessages(params.chatId),
  });

  sendMessage(text: string): void {
    this.chatStore.sendMessage(this.chatId(), text);
  }
}
