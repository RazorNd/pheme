import { inject, Injectable } from '@angular/core';
import {
  catchError,
  combineLatest,
  defer,
  filter,
  map,
  merge,
  Observable,
  of,
  OperatorFunction,
  ReplaySubject,
  scan,
  shareReplay,
  startWith,
  Subject,
  take,
} from 'rxjs';
import type {
  AssistantContentBlock,
  AssistantToolResult,
  ChatSummary,
  JsonValue,
  Message,
} from '../models/chat';
import {
  type ApiChat,
  ChatClient,
  type ChatStreamEvent,
  type CreateChatStreamEvent,
} from './chat-client';

type MessageAction =
  | { type: 'loaded'; messages: Message[] }
  | { type: 'userMessagePending'; pendingMessageId: string; text: string }
  | { type: 'userMessageFailed'; pendingMessageId: string }
  | { type: 'userMessageSaved'; pendingMessageId: string; messageId: string }
  | { type: 'assistantMessageFailed'; messageId: string }
  | { type: 'assistantMessageStarted'; messageId: string }
  | { type: 'assistantMessageTextDelta'; messageId: string; content: string }
  | {
      type: 'assistantToolCall';
      messageId: string;
      toolCallId: string;
      name: string;
      input: JsonValue;
    }
  | {
      type: 'assistantToolResult';
      messageId: string;
      toolCallId: string;
      result: AssistantToolResult;
    }
  | { type: 'assistantMessageCompleted'; messageId: string };

type ChatListAction =
  | { type: 'loaded'; chats: ChatSummary[] }
  | { type: 'upserted'; chat: ChatSummary };

type ChatMessageStreamEvent = Exclude<ChatStreamEvent, { type: 'chat.updated' }>;

interface ChatMessageAction {
  chatId: string;
  action: MessageAction;
}

interface StreamEventScanResult {
  pendingUserMessageId: string;
  assistantMessageId?: string;
  action: MessageAction | null;
}

function isChatCreatedEvent(
  event: CreateChatStreamEvent,
): event is Extract<CreateChatStreamEvent, { type: 'chat.created' }> {
  return event.type === 'chat.created';
}

function isChatListEvent(
  event: CreateChatStreamEvent,
): event is Extract<CreateChatStreamEvent, { type: 'chat.created' | 'chat.updated' }> {
  return event.type === 'chat.created' || event.type === 'chat.updated';
}

function isChatMessageStreamEvent(event: CreateChatStreamEvent): event is ChatMessageStreamEvent {
  return event.type !== 'chat.created' && event.type !== 'chat.updated';
}

function isMessageAction(action: MessageAction | null): action is MessageAction {
  return action !== null;
}

@Injectable({ providedIn: 'root' })
export class ChatStore {
  private readonly chatClient = inject(ChatClient);

  private readonly messagesByChat = new Map<string, Observable<Message[]>>();
  private readonly messageActions$ = new ReplaySubject<ChatMessageAction>();

  private readonly chatUpdates$ = new Subject<ChatSummary>();

  private readonly chats$ = merge(
    this.fetchChats(),
    this.chatUpdates$.pipe(map((chat): ChatListAction => ({ type: 'upserted', chat }))),
  ).pipe(
    scan((chats, action): ChatSummary[] => {
      if (action.type === 'loaded') {
        return action.chats;
      }

      return [action.chat, ...chats.filter((chat) => chat.id !== action.chat.id)];
    }, [] as ChatSummary[]),
    shareReplay(1),
  );

  loadChats(): Observable<ChatSummary[]> {
    return this.chats$;
  }

  loadMessages(chatId: string): Observable<Message[]> {
    const cachedMessages$ = this.messagesByChat.get(chatId);

    if (cachedMessages$) {
      return cachedMessages$;
    }

    const messages$ = this.createMessagesStream(chatId);

    this.fetchMessages(chatId).subscribe((action) =>
      this.dispatchMessageAction({ chatId, action }),
    );

    return messages$;
  }

  createChat(text: string): Observable<string> {
    const events$ = this.chatClient
      .createChat(text)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    const created$ = events$.pipe(
      filter(isChatCreatedEvent),
      take(1),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    events$.pipe(filter(isChatListEvent)).subscribe({
      next: (event) => this.chatUpdates$.next(this.toChatSummary(event.chat)),
      error: () => undefined,
    });

    const messageActions$ = events$.pipe(
      filter(isChatMessageStreamEvent),
      this.transformMessageAction(text),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    combineLatest([messageActions$, created$])
      .pipe(map(([action, { chat }]) => ({ action, chatId: chat.id }) as ChatMessageAction))
      .subscribe((action) => this.dispatchMessageAction(action));

    return created$.pipe(map(({ chat }) => chat.id));
  }

  sendMessage(chatId: string, text: string): void {
    const events$ = this.chatClient
      .sendMessage(chatId, text)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));

    events$.pipe(filter(isChatListEvent)).subscribe({
      next: (event) => this.chatUpdates$.next(this.toChatSummary(event.chat)),
      error: () => undefined,
    });

    events$
      .pipe(
        filter(isChatMessageStreamEvent),
        this.transformMessageAction(text),
        map((action) => ({ action, chatId }) as ChatMessageAction),
      )
      .subscribe((action) => this.dispatchMessageAction(action));
  }

  private transformMessageAction(
    userMessageText: string,
  ): OperatorFunction<ChatMessageStreamEvent, MessageAction> {
    const pendingUserMessageId = this.createPendingMessageId();
    return (source) =>
      source.pipe(
        catchError(() =>
          of<ChatMessageStreamEvent>({
            type: 'error',
            code: 'request_failed',
            message: 'Request failed',
          }),
        ),
        scan((result, event) => this.reduceStreamEvent(result, event), {
          pendingUserMessageId,
          action: null,
        } as StreamEventScanResult),
        map(({ action }) => action),
        filter(isMessageAction),
        startWith<MessageAction>({
          type: 'userMessagePending',
          pendingMessageId: pendingUserMessageId,
          text: userMessageText,
        }),
      );
  }

  private createMessagesStream(chatId: string): Observable<Message[]> {
    const messages$ = this.messageActionsForChat(chatId).pipe(
      scan(this.reduceMessageActions, []),
      startWith([]),
      shareReplay(1),
    );

    this.messagesByChat.set(chatId, messages$);

    return messages$;
  }

  private messageActionsForChat(chatId: string): Observable<MessageAction> {
    return this.messageActions$.pipe(
      filter((action) => action.chatId === chatId),
      map(({ action }) => action),
    );
  }

  private dispatchMessageAction(action: ChatMessageAction): void {
    this.messageActions$.next(action);
  }

  private readonly reduceMessageActions = (
    messages: Message[],
    action: MessageAction,
  ): Message[] => {
    if (action.type === 'loaded') {
      return this.mergeLoadedMessages(messages, action.messages);
    }

    switch (action.type) {
      case 'userMessagePending':
        return [
          ...messages,
          {
            id: action.pendingMessageId,
            text: action.text,
            author: 'user',
            status: 'pending',
          },
        ];
      case 'userMessageSaved':
        return this.updateMessageById(messages, action.pendingMessageId, (message) => {
          if (message.author !== 'user') {
            return message;
          }

          return { ...message, id: action.messageId, status: 'saved' };
        });
      case 'userMessageFailed':
        return this.updateMessageById(messages, action.pendingMessageId, (message) => {
          if (message.author !== 'user') {
            return message;
          }

          return { ...message, status: 'failed' };
        });
      case 'assistantMessageStarted':
        return [
          ...messages,
          {
            id: action.messageId,
            author: 'assistant',
            content: [],
            status: 'generating',
          },
        ];
      case 'assistantMessageTextDelta':
        return this.updateMessageById(messages, action.messageId, (message) => {
          if (message.author !== 'assistant') {
            return message;
          }

          return { ...message, content: this.appendText(message.content, action.content) };
        });
      case 'assistantToolCall':
        return this.updateMessageById(messages, action.messageId, (message) => {
          if (message.author !== 'assistant') {
            return message;
          }

          return {
            ...message,
            content: [
              ...message.content,
              {
                type: 'toolCall',
                toolCallId: action.toolCallId,
                name: action.name,
                input: action.input,
                status: 'running',
              },
            ],
          };
        });
      case 'assistantToolResult':
        return this.updateMessageById(messages, action.messageId, (message) => {
          if (message.author !== 'assistant') {
            return message;
          }

          return {
            ...message,
            content: message.content.map((block) =>
              block.type === 'toolCall' && block.toolCallId === action.toolCallId
                ? {
                    ...block,
                    status: action.result.isError ? 'failed' : 'completed',
                    result: action.result,
                  }
                : block,
            ),
          };
        });
      case 'assistantMessageCompleted':
        return this.updateMessageById(messages, action.messageId, (message) => {
          if (message.author !== 'assistant') {
            return message;
          }

          return { ...message, status: 'complete' };
        });
      case 'assistantMessageFailed':
        return this.updateMessageById(messages, action.messageId, (message) => {
          if (message.author !== 'assistant') {
            return message;
          }

          return {
            ...message,
            content: this.cancelRunningToolCalls(message.content),
            status: 'failed',
          };
        });
    }
  };

  private reduceStreamEvent(
    result: StreamEventScanResult,
    event: ChatMessageStreamEvent,
  ): StreamEventScanResult {
    switch (event.type) {
      case 'user.message.saved':
        return {
          ...result,
          action: {
            type: 'userMessageSaved',
            pendingMessageId: result.pendingUserMessageId,
            messageId: event.messageId,
          },
        };
      case 'assistant.message.started':
        return {
          ...result,
          assistantMessageId: event.messageId,
          action: { type: 'assistantMessageStarted', messageId: event.messageId },
        };
      case 'assistant.message.text.delta':
        return {
          ...result,
          action: {
            type: 'assistantMessageTextDelta',
            messageId: this.requireAssistantMessageId(result),
            content: event.content,
          },
        };
      case 'assistant.message.tool.call':
        return {
          ...result,
          action: {
            type: 'assistantToolCall',
            messageId: this.requireAssistantMessageId(result),
            toolCallId: event.toolCallId,
            name: event.name,
            input: event.input,
          },
        };
      case 'assistant.message.tool.result':
        return {
          ...result,
          action: {
            type: 'assistantToolResult',
            messageId: this.requireAssistantMessageId(result),
            toolCallId: event.toolCallId,
            result: event.result,
          },
        };
      case 'assistant.message.completed':
        return {
          ...result,
          action: {
            type: 'assistantMessageCompleted',
            messageId: this.requireAssistantMessageId(result),
          },
        };
      case 'error':
        return {
          ...result,
          action: result.assistantMessageId
            ? { type: 'assistantMessageFailed', messageId: result.assistantMessageId }
            : { type: 'userMessageFailed', pendingMessageId: result.pendingUserMessageId },
        };
    }
  }

  private requireAssistantMessageId(result: StreamEventScanResult): string {
    if (!result.assistantMessageId) {
      throw new Error('Received assistant stream event before assistant.message.started.');
    }

    return result.assistantMessageId;
  }

  private updateMessageById(
    messages: Message[],
    messageId: string,
    update: (message: Message) => Message,
  ): Message[] {
    return messages.map((message) => (message.id === messageId ? update(message) : message));
  }

  private appendText(content: AssistantContentBlock[], text: string): AssistantContentBlock[] {
    const lastBlock = content.at(-1);

    if (lastBlock?.type === 'text') {
      return [...content.slice(0, -1), { ...lastBlock, text: `${lastBlock.text}${text}` }];
    }

    return [...content, { type: 'text', text }];
  }

  private cancelRunningToolCalls(content: AssistantContentBlock[]): AssistantContentBlock[] {
    return content.map((block) =>
      block.type === 'toolCall' && block.status === 'running'
        ? { ...block, status: 'cancelled' }
        : block,
    );
  }

  private mergeLoadedMessages(currentMessages: Message[], loadedMessages: Message[]): Message[] {
    if (currentMessages.length === 0) {
      return loadedMessages;
    }

    const loadedMessageIds = new Set(loadedMessages.map(({ id }) => id));
    const localMessages = currentMessages.filter(({ id }) => !loadedMessageIds.has(id));

    return [...loadedMessages, ...localMessages];
  }

  private createPendingMessageId(): string {
    return `pending-${crypto.randomUUID()}`;
  }

  private fetchChats() {
    return defer(() => this.chatClient.loadChats()).pipe(
      map(
        (response): ChatListAction => ({
          type: 'loaded',
          chats: response.map((chat) => this.toChatSummary(chat)),
        }),
      ),
    );
  }

  private toChatSummary({ id, title }: ApiChat): ChatSummary {
    return { id, title };
  }

  private fetchMessages(chatId: string) {
    return this.chatClient.loadMessages(chatId).pipe(
      map(
        (messages): MessageAction => ({
          type: 'loaded',
          messages: messages.map(
            ({ content, id, role }): Message =>
              role === 'user'
                ? { id, author: role, status: 'saved', text: content }
                : { id, author: role, status: 'complete', content },
          ),
        }),
      ),
    );
  }
}
