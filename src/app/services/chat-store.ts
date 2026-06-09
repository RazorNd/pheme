import { computed, Injectable, signal } from '@angular/core';
import { initialChats } from '../data/initial-chats';
import { Chat, ChatSummary } from '../models/chat';

@Injectable({ providedIn: 'root' })
export class ChatStore {
  private readonly chatsState = signal<Chat[]>(initialChats);

  readonly chats = this.chatsState.asReadonly();
  readonly chatSummaries = computed<ChatSummary[]>(() =>
    this.chatsState().map(({ id, title }) => ({ id, title })),
  );

  chatById(chatId: number): Chat | undefined {
    return this.chatsState().find((chat) => chat.id === chatId);
  }

  createChat(): number {
    const nextId = Math.max(...this.chatsState().map((chat) => chat.id)) + 1;

    this.chatsState.update((chats) => [
      ...chats,
      {
        id: nextId,
        title: `New chat ${nextId}`,
        messages: [{ author: 'assistant', text: 'New conversation created. Send the first message.' }],
      },
    ]);

    return nextId;
  }

  sendMessage(chatId: number, text: string): void {
    this.chatsState.update((chats) =>
      chats.map((chat) =>
        chat.id === chatId ? { ...chat, messages: [...chat.messages, { author: 'user', text }] } : chat,
      ),
    );
  }
}
