import { randomUUID } from 'node:crypto';
import { concatMap, delay, from, map, Observable, of, tap } from 'rxjs';
import { readAssistantResponse } from './assistant-responses.mts';
import { seedChatHistories, type SeedMessage } from './seed-data.mts';
import type {
  AssistantContentBlock,
  AssistantMessage,
  AssistantResponseBlock,
  AssistantResponseSource,
  AssistantTextDeltaEvent,
  AssistantToolCallEvent,
  AssistantToolResultEvent,
  Chat,
  ChatMockBehavior,
  ChatMockBehaviorPatch,
  ChatStreamEvent,
  CreateChatStreamEvent,
  Message,
  StreamErrorEvent,
  StreamEvent,
  UserMessage,
} from './types.mts';

const defaultBehavior: ChatMockBehavior = {
  delays: {
    chatCreatedMs: 500,
    userMessageSavedMs: 1500,
    assistantMessageStartedMs: 1500,
    chunkMs: 400,
    toolCallMs: 400,
    toolResultMs: 800,
    assistantMessageCompletedMs: 320,
    errorMs: 320,
  },
  response: { type: 'preset', name: 'short-summary' },
  failAfterEvents: null,
  errorCode: 'llm_generation_failed',
  errorMessage: 'Failed to generate assistant response.',
  tokenMinLength: 4,
  tokenMaxLength: 6,
};

type AssistantContentEvent =
  | AssistantTextDeltaEvent
  | AssistantToolCallEvent
  | AssistantToolResultEvent;

interface DelayedStreamEvent<T extends StreamEvent> {
  event: T | (() => T);
  delayMs: number;
  commit?: () => void;
}

interface DelayedAssistantContentEvent {
  event: AssistantContentEvent;
  delayMs: number;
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
    this.chats = structuredClone(seedChatHistories.map(({ chat }) => chat));
    this.messagesByChatId = new Map(
      seedChatHistories.map(({ chat, messages }) => [
        chat.id,
        messages.map((message) => this.createMessageFromSeed(chat.id, message)),
      ]),
    );
    this.defaultNewChatBehavior = this.cloneBehavior(defaultBehavior);
    this.chatBehaviors = new Map(
      this.chats.map((chat) => [chat.id, this.cloneBehavior(this.defaultNewChatBehavior)]),
    );
  }

  listChats(limit: number): Chat[] {
    return structuredClone(
      [...this.chats]
        .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
        .slice(0, limit),
    );
  }

  getChat(chatId: string): Chat | undefined {
    const chat = this.chats.find(({ id }) => id === chatId);
    return chat ? structuredClone(chat) : undefined;
  }

  listMessages(chatId: string): Message[] | undefined {
    const messages = this.messagesByChatId.get(chatId);
    return messages ? structuredClone(messages) : undefined;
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
    const assistantResponse = this.readAssistantContent(behavior.response);
    const assistantEvents = this.createAssistantContentEvents(assistantResponse, behavior);
    const chat: Chat = {
      id: this.createChatId(),
      title: 'New chat',
      createdAt: timestamp,
      updatedAt: timestamp,
      lastMessagePreview: content,
    };
    const generatedTitle = this.createTitle(content);
    const userMessage = this.createUserMessage(chat.id, content, timestamp);
    const assistantMessage = this.createAssistantMessage(chat.id, timestamp);

    const events: DelayedStreamEvent<CreateChatStreamEvent>[] = [
      {
        event: { type: 'chat.created', chat: structuredClone(chat) },
        delayMs: behavior.delays.chatCreatedMs,
        commit: () => {
          this.chats = [structuredClone(chat), ...this.chats];
          this.messagesByChatId.set(chat.id, []);
          this.chatBehaviors.set(chat.id, behavior);
        },
      },
      {
        event: () => ({ type: 'chat.updated', chat: this.requireChat(chat.id) }),
        delayMs: 0,
        commit: () => this.updateChatTitle(chat.id, generatedTitle),
      },
      ...this.createMessageStreamEvents(userMessage, assistantMessage, assistantEvents, behavior),
    ];

    return this.streamEvents(events);
  }

  sendMessageStream(chatId: string, content: string): Observable<ChatStreamEvent> | undefined {
    if (!this.messagesByChatId.has(chatId)) {
      return undefined;
    }

    const timestamp = new Date().toISOString();
    const behavior = this.getChatBehavior(chatId);
    const assistantResponse = this.readAssistantContent(behavior.response);
    const assistantEvents = this.createAssistantContentEvents(assistantResponse, behavior);
    const userMessage = this.createUserMessage(chatId, content, timestamp);
    const assistantMessage = this.createAssistantMessage(chatId, timestamp);

    return this.streamEvents(
      this.createMessageStreamEvents(userMessage, assistantMessage, assistantEvents, behavior),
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
    userMessage: UserMessage,
    assistantMessage: AssistantMessage,
    assistantEvents: DelayedAssistantContentEvent[],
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
        commit: () => this.appendMessage(assistantMessage),
      },
      ...this.createAssistantStreamEvents(assistantMessage.id, assistantEvents, behavior),
    ];
  }

  private createAssistantStreamEvents(
    assistantMessageId: string,
    contentEvents: DelayedAssistantContentEvent[],
    behavior: ChatMockBehavior,
  ): DelayedStreamEvent<ChatStreamEvent>[] {
    const events: DelayedStreamEvent<ChatStreamEvent>[] = [];

    for (const [index, contentEvent] of contentEvents.entries()) {
      if (behavior.failAfterEvents !== null && index >= behavior.failAfterEvents) {
        events.push(this.createStreamErrorEvent(assistantMessageId, behavior));
        return events;
      }

      events.push({
        ...contentEvent,
        commit: () => this.applyAssistantContentEvent(assistantMessageId, contentEvent.event),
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

  private createStreamErrorEvent(
    assistantMessageId: string,
    behavior: ChatMockBehavior,
  ): DelayedStreamEvent<StreamErrorEvent> {
    return {
      event: { type: 'error', code: behavior.errorCode, message: behavior.errorMessage },
      delayMs: behavior.delays.errorMs,
      commit: () => this.cancelRunningToolCalls(assistantMessageId),
    };
  }

  private createAssistantContentEvents(
    blocks: AssistantResponseBlock[],
    behavior: ChatMockBehavior,
  ): DelayedAssistantContentEvent[] {
    return blocks.flatMap((block): DelayedAssistantContentEvent[] => {
      if (block.type === 'text') {
        return this.createContentChunks(block.text, behavior).map((content) => ({
          event: { type: 'assistant.message.text.delta', content },
          delayMs: behavior.delays.chunkMs,
        }));
      }

      const toolCallId = block.toolCallId ?? this.createToolCallId();
      return [
        {
          event: {
            type: 'assistant.message.tool.call',
            toolCallId,
            name: block.name,
            input: structuredClone(block.input),
          },
          delayMs: behavior.delays.toolCallMs,
        },
        {
          event: {
            type: 'assistant.message.tool.result',
            toolCallId,
            result: structuredClone(block.result),
          },
          delayMs: behavior.delays.toolResultMs,
        },
      ];
    });
  }

  private streamEvents<T extends StreamEvent>(events: DelayedStreamEvent<T>[]): Observable<T> {
    return from(events).pipe(
      concatMap((event) => of(event).pipe(delay(event.delayMs))),
      tap(({ commit }) => commit?.()),
      map(({ event }) => (typeof event === 'function' ? event() : event)),
    );
  }

  private applyAssistantContentEvent(messageId: string, event: AssistantContentEvent): void {
    this.updateAssistantMessage(messageId, (message) => {
      switch (event.type) {
        case 'assistant.message.text.delta':
          return { ...message, content: this.appendText(message.content, event.content) };
        case 'assistant.message.tool.call':
          return {
            ...message,
            content: [
              ...message.content,
              {
                type: 'toolCall',
                toolCallId: event.toolCallId,
                name: event.name,
                input: structuredClone(event.input),
                status: 'running',
              },
            ],
          };
        case 'assistant.message.tool.result':
          return {
            ...message,
            content: message.content.map((block) =>
              block.type === 'toolCall' && block.toolCallId === event.toolCallId
                ? {
                    ...block,
                    status: event.result.isError ? 'failed' : 'completed',
                    result: structuredClone(event.result),
                  }
                : block,
            ),
          };
      }
    });
  }

  private appendText(content: AssistantContentBlock[], text: string): AssistantContentBlock[] {
    const lastBlock = content.at(-1);

    if (lastBlock?.type === 'text') {
      return [...content.slice(0, -1), { ...lastBlock, text: `${lastBlock.text}${text}` }];
    }

    return [...content, { type: 'text', text }];
  }

  private cancelRunningToolCalls(messageId: string): void {
    this.updateAssistantMessage(messageId, (message) => ({
      ...message,
      content: message.content.map((block) =>
        block.type === 'toolCall' && block.status === 'running'
          ? { ...block, status: 'cancelled' }
          : block,
      ),
    }));
  }

  private updateAssistantMessage(
    messageId: string,
    update: (message: AssistantMessage) => AssistantMessage,
  ): void {
    for (const [chatId, messages] of this.messagesByChatId) {
      const messageIndex = messages.findIndex((message) => message.id === messageId);

      if (messageIndex === -1) {
        continue;
      }

      const message = messages[messageIndex];
      if (message.role !== 'assistant') {
        return;
      }

      const updatedMessage = update(message);
      messages[messageIndex] = updatedMessage;
      this.updateChatPreview(
        chatId,
        this.createAssistantPreview(updatedMessage.content),
        new Date().toISOString(),
      );
      return;
    }
  }

  private createAssistantPreview(content: AssistantContentBlock[]): string {
    const text = content
      .filter(
        (block): block is Extract<AssistantContentBlock, { type: 'text' }> => block.type === 'text',
      )
      .map((block) => block.text)
      .join('')
      .trim();

    if (text.length > 0) {
      return text;
    }

    for (let index = content.length - 1; index >= 0; index -= 1) {
      const block = content[index];
      if (block.type === 'toolCall') {
        return `Used ${block.name}`;
      }
    }

    return '';
  }

  private updateChatTitle(chatId: string, title: string): void {
    this.chats = this.chats.map((chat) => (chat.id === chatId ? { ...chat, title } : chat));
  }

  private createUserMessage(chatId: string, content: string, createdAt: string): UserMessage {
    return {
      id: this.createMessageId(),
      chatId,
      role: 'user',
      content,
      createdAt,
    };
  }

  private createAssistantMessage(chatId: string, createdAt: string): AssistantMessage {
    return {
      id: this.createMessageId(),
      chatId,
      role: 'assistant',
      content: [],
      createdAt,
    };
  }

  private createMessageFromSeed(chatId: string, message: SeedMessage): Message {
    return message.role === 'user'
      ? { ...message, chatId }
      : { ...message, chatId, content: [{ type: 'text', text: message.content }] };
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

  private appendMessage(message: Message): void {
    this.messagesByChatId.get(message.chatId)?.push(structuredClone(message));
  }

  private readAssistantContent(source: AssistantResponseSource): AssistantResponseBlock[] {
    return readAssistantResponse(source);
  }

  private createContentChunks(content: string, behavior: ChatMockBehavior): string[] {
    const chunks: string[] = [];
    const tokenMinLength = Math.min(behavior.tokenMinLength, behavior.tokenMaxLength);
    const tokenMaxLength = Math.max(behavior.tokenMinLength, behavior.tokenMaxLength);
    const tokenLengthRange = tokenMaxLength - tokenMinLength + 1;
    const wordsWithWhitespace = content.match(/\s*\S+\s*/g) ?? [];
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

  private createToolCallId(): string {
    return `call_${randomUUID()}`;
  }

  private cloneBehavior(behavior: ChatMockBehavior): ChatMockBehavior {
    return structuredClone(behavior);
  }

  private mergeBehavior(
    behavior: ChatMockBehavior,
    behaviorPatch: ChatMockBehaviorPatch,
  ): ChatMockBehavior {
    return structuredClone({
      ...behavior,
      ...behaviorPatch,
      delays: { ...behavior.delays, ...behaviorPatch.delays },
      response: behaviorPatch.response ?? behavior.response,
    });
  }
}

export const mockState = new MockState();
