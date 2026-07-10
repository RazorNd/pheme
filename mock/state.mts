import { randomUUID } from 'node:crypto';
import { concatMap, delay, from, map, Observable, of, tap } from 'rxjs';
import { readAssistantResponse } from './assistant-responses.mts';
import { seedChatHistories } from './seed-data.mts';
import type {
  AssistantResponseSource,
  Chat,
  ChatMockBehavior,
  ChatMockBehaviorPatch,
  ChatStreamEvent,
  CreateChatStreamEvent,
  Message,
  StreamEvent,
} from './types.mts';

const defaultBehavior: ChatMockBehavior = {
  delays: {
    chatCreatedMs: 500,
    userMessageSavedMs: 1500,
    assistantMessageStartedMs: 1500,
    chunkMs: 400,
    assistantMessageCompletedMs: 320,
    errorMs: 320,
  },
  response: { type: 'preset', name: 'short-summary' },
  failAfterChunks: null,
  errorCode: 'llm_generation_failed',
  errorMessage: 'Failed to generate assistant response.',
  tokenMinLength: 4,
  tokenMaxLength: 6,
};

interface DelayedStreamEvent<T extends StreamEvent> {
  event: T | (() => T);
  delayMs: number;
  commit?: () => void;
}

export class MockState {
  private chats: Chat[] = [];
  private messagesByChatId = new Map<string, Message[]>();
  private defaultNewChatBehavior: ChatMockBehavior = this.cloneBehavior(defaultBehavior);
  private chatBehaviors = new Map<string, ChatMockBehavior>();

  constructor() {
    this.reset();
  }

  reset(): void {
    this.chats = seedChatHistories.map(({ chat }) => ({ ...chat }));
    this.messagesByChatId = new Map(
      seedChatHistories.map(({ chat, messages }) => [
        chat.id,
        messages.map((message) => ({ ...message, chatId: chat.id })),
      ]),
    );
    this.defaultNewChatBehavior = this.cloneBehavior(defaultBehavior);
    this.chatBehaviors = new Map(
      this.chats.map((chat) => [chat.id, this.cloneBehavior(this.defaultNewChatBehavior)]),
    );
  }

  listChats(limit: number): Chat[] {
    return [...this.chats]
      .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
      .slice(0, limit)
      .map((chat) => ({ ...chat }));
  }

  getChat(chatId: string): Chat | undefined {
    const chat = this.chats.find(({ id }) => id === chatId);
    return chat ? { ...chat } : undefined;
  }

  listMessages(chatId: string): Message[] | undefined {
    const messages = this.messagesByChatId.get(chatId);
    return messages?.map((message) => ({ ...message }));
  }

  deleteChat(chatId: string): boolean {
    const initialLength = this.chats.length;
    this.chats = this.chats.filter(({ id }) => id !== chatId);
    this.messagesByChatId.delete(chatId);
    this.chatBehaviors.delete(chatId);

    return this.chats.length !== initialLength;
  }

  createChatStream(content: string): Observable<CreateChatStreamEvent> {
    const timestamp = new Date().toISOString();
    const behavior = this.cloneBehavior(this.defaultNewChatBehavior);
    const assistantContent = this.readAssistantContent(behavior.response);
    const chunks = this.createContentChunks(assistantContent, behavior);
    const chat: Chat = {
      id: this.createChatId(),
      title: 'New chat',
      createdAt: timestamp,
      updatedAt: timestamp,
      lastMessagePreview: content,
    };
    const generatedTitle = this.createTitle(content);
    const userMessage = this.createMessage(chat.id, 'user', content, timestamp);
    const assistantMessage = this.createMessage(
      chat.id,
      'assistant',
      this.getPersistedAssistantContent(chunks, behavior),
      timestamp,
    );

    const events: DelayedStreamEvent<CreateChatStreamEvent>[] = [
      {
        event: { type: 'chat.created', chat: this.cloneChat(chat) },
        delayMs: behavior.delays.chatCreatedMs,
        commit: () => {
          this.chats = [this.cloneChat(chat), ...this.chats];
          this.messagesByChatId.set(chat.id, []);
          this.chatBehaviors.set(chat.id, behavior);
        },
      },
      {
        event: () => ({ type: 'chat.updated', chat: this.requireChat(chat.id) }),
        delayMs: 0,
        commit: () => this.updateChatTitle(chat.id, generatedTitle),
      },
      ...this.createMessageStreamEvents(userMessage, assistantMessage, chunks, behavior),
    ];

    return this.streamEvents(events);
  }

  sendMessageStream(chatId: string, content: string): Observable<ChatStreamEvent> | undefined {
    const messages = this.messagesByChatId.get(chatId);

    if (!messages) {
      return undefined;
    }

    const timestamp = new Date().toISOString();
    const behavior = this.getChatBehavior(chatId);
    const assistantContent = this.readAssistantContent(behavior.response);
    const chunks = this.createContentChunks(assistantContent, behavior);
    const userMessage = this.createMessage(chatId, 'user', content, timestamp);
    const assistantMessage = this.createMessage(
      chatId,
      'assistant',
      this.getPersistedAssistantContent(chunks, behavior),
      timestamp,
    );

    return this.streamEvents(
      this.createMessageStreamEvents(userMessage, assistantMessage, chunks, behavior),
    );
  }

  getDefaultNewChatBehavior(): ChatMockBehavior {
    return this.cloneBehavior(this.defaultNewChatBehavior);
  }

  setDefaultNewChatBehavior(behaviorPatch: ChatMockBehaviorPatch): ChatMockBehavior {
    this.defaultNewChatBehavior = this.mergeBehavior(this.defaultNewChatBehavior, behaviorPatch);
    return this.getDefaultNewChatBehavior();
  }

  getChatBehavior(chatId: string): ChatMockBehavior {
    return this.cloneBehavior(this.chatBehaviors.get(chatId) ?? this.defaultNewChatBehavior);
  }

  setChatBehavior(
    chatId: string,
    behaviorPatch: ChatMockBehaviorPatch,
  ): ChatMockBehavior | undefined {
    if (!this.messagesByChatId.has(chatId)) {
      return undefined;
    }

    this.chatBehaviors.set(chatId, this.mergeBehavior(this.getChatBehavior(chatId), behaviorPatch));
    return this.getChatBehavior(chatId);
  }

  private createMessageStreamEvents(
    userMessage: Message,
    assistantMessage: Message,
    chunks: string[],
    behavior: ChatMockBehavior,
  ): DelayedStreamEvent<ChatStreamEvent>[] {
    return [
      {
        event: { type: 'user.message.saved', messageId: userMessage.id },
        delayMs: behavior.delays.userMessageSavedMs,
        commit: () => {
          this.appendMessage(userMessage);
          this.updateChatPreview(userMessage.chatId, userMessage.content, userMessage.createdAt);
        },
      },
      {
        event: () => ({ type: 'chat.updated', chat: this.requireChat(userMessage.chatId) }),
        delayMs: 0,
      },
      {
        event: { type: 'assistant.message.started', messageId: assistantMessage.id },
        delayMs: behavior.delays.assistantMessageStartedMs,
        commit: () => this.appendMessage({ ...assistantMessage, content: '' }),
      },
      ...this.createAssistantStreamEvents(assistantMessage.id, chunks, behavior),
    ];
  }

  private createAssistantStreamEvents(
    assistantMessageId: string,
    chunks: string[],
    behavior: ChatMockBehavior,
  ): DelayedStreamEvent<ChatStreamEvent>[] {
    const events: DelayedStreamEvent<ChatStreamEvent>[] = [];
    const failAfterChunks = behavior.failAfterChunks;

    for (const [index, content] of chunks.entries()) {
      if (failAfterChunks !== null && index >= failAfterChunks) {
        events.push({
          event: { type: 'error', code: behavior.errorCode, message: behavior.errorMessage },
          delayMs: behavior.delays.errorMs,
        });
        return events;
      }

      events.push({
        event: { type: 'assistant.message.delta', content },
        delayMs: behavior.delays.chunkMs,
        commit: () => this.appendAssistantContent(assistantMessageId, content),
      });
    }

    events.push({
      event: { type: 'assistant.message.completed' },
      delayMs: behavior.delays.assistantMessageCompletedMs,
    });
    events.push({
      event: () => ({ type: 'chat.updated', chat: this.requireChatByMessage(assistantMessageId) }),
      delayMs: 0,
    });
    return events;
  }

  private streamEvents<T extends StreamEvent>(events: DelayedStreamEvent<T>[]): Observable<T> {
    return from(events).pipe(
      concatMap((event) => of(event).pipe(delay(event.delayMs))),
      tap(({ commit }) => commit?.()),
      map(({ event }) => (typeof event === 'function' ? event() : event)),
    );
  }

  private updateChatTitle(chatId: string, title: string): void {
    this.chats = this.chats.map((chat) => (chat.id === chatId ? { ...chat, title } : chat));
  }

  private createMessage(
    chatId: string,
    role: Message['role'],
    content: string,
    createdAt: string,
  ): Message {
    return {
      id: this.createMessageId(),
      chatId,
      role,
      content,
      createdAt,
    };
  }

  private updateChatPreview(chatId: string, preview: string, updatedAt: string): void {
    this.chats = this.chats.map((chat) =>
      chat.id === chatId ? { ...chat, lastMessagePreview: preview, updatedAt } : chat,
    );
  }

  private requireChat(chatId: string): Chat {
    const chat = this.getChat(chatId);

    if (!chat) {
      throw new Error(`Chat ${chatId} not found.`);
    }

    return chat;
  }

  private requireChatByMessage(messageId: string): Chat {
    for (const [chatId, messages] of this.messagesByChatId) {
      if (messages.some((message) => message.id === messageId)) {
        return this.requireChat(chatId);
      }
    }

    throw new Error(`Message ${messageId} not found.`);
  }

  private cloneChat(chat: Chat): Chat {
    return { ...chat };
  }

  private appendMessage(message: Message): void {
    const messages = this.messagesByChatId.get(message.chatId);

    if (!messages) {
      return;
    }

    messages.push(message);
  }

  private appendAssistantContent(messageId: string, content: string): void {
    for (const [chatId, messages] of this.messagesByChatId) {
      const messageIndex = messages.findIndex((message) => message.id === messageId);

      if (messageIndex === -1) {
        continue;
      }

      const message = messages[messageIndex];

      if (message.role !== 'assistant') {
        return;
      }

      messages[messageIndex] = { ...message, content: `${message.content}${content}` };
      this.updateChatPreview(chatId, messages[messageIndex].content, new Date().toISOString());
      return;
    }
  }

  private readAssistantContent(source: AssistantResponseSource): string {
    return readAssistantResponse(source);
  }

  private getPersistedAssistantContent(chunks: string[], behavior: ChatMockBehavior): string {
    if (behavior.failAfterChunks === null) {
      return chunks.join('');
    }

    return chunks.slice(0, behavior.failAfterChunks).join('');
  }

  private createContentChunks(content: string, behavior: ChatMockBehavior): string[] {
    const chunks: string[] = [];
    const tokenMinLength = Math.min(behavior.tokenMinLength, behavior.tokenMaxLength);
    const tokenMaxLength = Math.max(behavior.tokenMinLength, behavior.tokenMaxLength);
    const tokenLengthRange = tokenMaxLength - tokenMinLength + 1;
    const wordsWithWhitespace = content.match(/\S+\s*/g) ?? [];
    let tokenIndex = 0;

    for (const word of wordsWithWhitespace) {
      for (let start = 0; start < word.length; ) {
        const tokenLength = tokenMinLength + (tokenIndex % tokenLengthRange);
        chunks.push(word.slice(start, start + tokenLength));
        start += tokenLength;
        tokenIndex += 1;
      }
    }

    return chunks;
  }

  private createTitle(content: string): string {
    const title = content.trim().replace(/\s+/g, ' ').slice(0, 40);
    return title || 'New chat';
  }

  private createChatId(): string {
    return `chat_${randomUUID()}`;
  }

  private createMessageId(): string {
    return `msg_${randomUUID()}`;
  }

  private cloneBehavior(behavior: ChatMockBehavior): ChatMockBehavior {
    return {
      ...behavior,
      delays: { ...behavior.delays },
      response: { ...behavior.response },
    };
  }

  private mergeBehavior(
    behavior: ChatMockBehavior,
    behaviorPatch: ChatMockBehaviorPatch,
  ): ChatMockBehavior {
    return {
      ...behavior,
      ...behaviorPatch,
      delays: { ...behavior.delays, ...behaviorPatch.delays },
      response: behaviorPatch.response ? { ...behaviorPatch.response } : { ...behavior.response },
    };
  }
}

export const mockState = new MockState();
