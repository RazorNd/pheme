import { inject, Injectable } from '@angular/core';
import {
  catchError,
  EMPTY,
  filter,
  map,
  merge,
  Observable,
  ReplaySubject,
  scan,
  shareReplay,
  startWith,
  Subject,
  take,
  withLatestFrom,
} from 'rxjs';
import type { ChatSummary, Message } from '../models/chat';
import { ChatClient, type ChatStreamEvent, type CreateChatStreamEvent } from './chat-client';

type MessageAction =
  | { type: 'loaded'; messages: Message[] }
  | { type: 'userMessage'; text: string }
  | { type: 'streamEvent'; event: ChatStreamEvent };

type ChatListAction =
  | { type: 'loaded'; chats: ChatSummary[] }
  | { type: 'created'; chat: ChatSummary };

interface ChatMessageAction {
  chatId: string;
  action: MessageAction;
}

function isChatCreatedEvent(
  event: CreateChatStreamEvent,
): event is Extract<CreateChatStreamEvent, { type: 'chat.created' }> {
  return event.type === 'chat.created';
}

function isChatMessageStreamEvent(event: CreateChatStreamEvent): event is ChatStreamEvent {
  return event.type !== 'chat.created';
}

@Injectable({ providedIn: 'root' })
export class ChatStore {
  private readonly http = inject(ChatClient);

  private readonly messagesByChat = new Map<string, Observable<Message[]>>();
  private readonly messageActions$ = new ReplaySubject<ChatMessageAction>();

  private readonly createdChats$ = new Subject<ChatSummary>();

  private readonly chats$ = merge(
    this.http.loadChats().pipe(
      map(
        (response): ChatListAction => ({
          type: 'loaded',
          chats: response.map(
            ({ id, title }): ChatSummary => ({
              id,
              title,
            }),
          ),
        }),
      ),
    ),
    this.createdChats$.pipe(map((chat): ChatListAction => ({ type: 'created', chat }))),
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

    this.messagesByChat.set(chatId, messages$);

    return messages$;
  }

  createChat(text: string): Observable<string> {
    const events$ = this.http.createChat(text).pipe(
      catchError(() => EMPTY),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    const created$ = events$.pipe(
      filter(isChatCreatedEvent),
      take(1),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    created$.subscribe((event) => {
      this.messagesByChat.set(
        event.chatId,
        this.createMessagesStream(event.chatId, [{ text, author: 'user' }], false),
      );
      this.createdChats$.next({ id: event.chatId, title: event.title });
    });

    events$
      .pipe(filter(isChatMessageStreamEvent), withLatestFrom(created$))
      .subscribe(([event, { chatId }]) => {
        this.dispatchMessageAction(chatId, { type: 'streamEvent', event });
      });

    return created$.pipe(map((event) => event.chatId));
  }

  sendMessage(chatId: string, text: string): void {
    this.dispatchMessageAction(chatId, { type: 'userMessage', text });

    this.http.sentMessage(chatId, text).subscribe((event) => {
      this.dispatchMessageAction(chatId, { type: 'streamEvent', event });
    });
  }

  private createMessagesStream(
    chatId: string,
    initialMessages: Message[] = [],
    fetchInitialMessages = true,
  ): Observable<Message[]> {
    const actions$ = this.messageActionsForChat(chatId);
    const source$ = fetchInitialMessages ? merge(this.fetchMessages(chatId), actions$) : actions$;

    return source$.pipe(
      scan(this.reduceMessageActions, initialMessages),
      startWith(initialMessages),
      shareReplay(1),
    );
  }

  private messageActionsForChat(chatId: string): Observable<MessageAction> {
    return this.messageActions$.pipe(
      filter((action) => action.chatId === chatId),
      map(({ action }) => action),
    );
  }

  private dispatchMessageAction(chatId: string, action: MessageAction): void {
    this.messageActions$.next({ chatId, action });
  }

  private readonly reduceMessageActions = (
    messages: Message[],
    action: MessageAction,
  ): Message[] => {
    if (action.type === 'loaded') {
      return action.messages;
    }

    if (action.type === 'userMessage') {
      return [...messages, { text: action.text, author: 'user' }];
    }

    switch (action.event.type) {
      case 'assistant.message.started':
        return [...messages, { text: '', author: 'assistant' }];
      case 'assistant.message.delta': {
        const lastMessage = messages.at(-1);

        if (!lastMessage || lastMessage.author !== 'assistant') {
          return [...messages, { text: action.event.content, author: 'assistant' }];
        }

        return [
          ...messages.slice(0, -1),
          { ...lastMessage, text: `${lastMessage.text}${action.event.content}` },
        ];
      }
      default:
        return messages;
    }
  };

  private fetchMessages(chatId: string) {
    return this.http.loadMessages(chatId).pipe(
      map(
        (messages): MessageAction => ({
          type: 'loaded',
          messages: messages.map(
            ({ content, role }): Message => ({
              author: role,
              text: content,
            }),
          ),
        }),
      ),
    );
  }
}
