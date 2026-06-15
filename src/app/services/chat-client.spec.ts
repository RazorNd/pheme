import { HttpDownloadProgressEvent, HttpEventType } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ChatClient, type ChatStreamEvent, type CreateChatStreamEvent } from './chat-client';

describe('ChatClient', () => {
  let client: ChatClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    client = TestBed.inject(ChatClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('loads chats from the list response', () => {
    const chats = [
      {
        id: 'chat-1',
        title: 'First chat',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        lastMessagePreview: 'Hello',
      },
    ];
    const received: unknown[] = [];

    client.loadChats().subscribe((value) => received.push(value));

    const request = http.expectOne('/api/chats');
    expect(request.request.method).toBe('GET');

    request.flush({ items: chats });

    expect(received).toEqual([chats]);
  });

  it('loads chat messages from the list response', () => {
    const messages = [
      {
        id: 'message-1',
        chatId: 'chat-1',
        role: 'user' as const,
        content: 'Hello',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const received: unknown[] = [];

    client.loadMessages('chat-1').subscribe((value) => received.push(value));

    const request = http.expectOne('/api/chats/chat-1/messages');
    expect(request.request.method).toBe('GET');

    request.flush({ items: messages });

    expect(received).toEqual([messages]);
  });

  it('creates a chat with a streaming JSON lines request', () => {
    const received: CreateChatStreamEvent[] = [];

    client.createChat('Start chat').subscribe((event) => received.push(event));

    const request = http.expectOne('/api/chats');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ content: 'Start chat' });
    expect(request.request.reportProgress).toBe(true);
    expect(request.request.responseType).toBe('text');

    emitJsonLineProgress(request, [{ type: 'chat.created', chatId: 'chat-1', title: 'New chat' }]);
    request.flush(
      jsonLines([
        { type: 'chat.created', chatId: 'chat-1', title: 'New chat' },
        { type: 'user.message.saved', messageId: 'user-1' },
      ]),
    );

    expect(received).toEqual([
      { type: 'chat.created', chatId: 'chat-1', title: 'New chat' },
      { type: 'user.message.saved', messageId: 'user-1' },
    ]);
  });

  it('sends a chat message with a streaming JSON lines request', () => {
    const received: ChatStreamEvent[] = [];

    client.sentMessage('chat-1', 'Hello').subscribe((event) => received.push(event));

    const request = http.expectOne('/api/chats/chat-1/messages');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ content: 'Hello' });
    expect(request.request.reportProgress).toBe(true);
    expect(request.request.responseType).toBe('text');

    emitJsonLineProgress(request, [{ type: 'user.message.saved', messageId: 'user-1' }]);
    request.flush(
      jsonLines([
        { type: 'user.message.saved', messageId: 'user-1' },
        { type: 'assistant.message.started', messageId: 'assistant-1' },
        { type: 'assistant.message.delta', content: 'Hi' },
        { type: 'assistant.message.completed' },
      ]),
    );

    expect(received).toEqual([
      { type: 'user.message.saved', messageId: 'user-1' },
      { type: 'assistant.message.started', messageId: 'assistant-1' },
      { type: 'assistant.message.delta', content: 'Hi' },
      { type: 'assistant.message.completed' },
    ]);
  });
});

function emitJsonLineProgress(
  request: TestRequest,
  records: unknown[],
): void {
  const partialText = jsonLines(records);

  request.event({
    type: HttpEventType.DownloadProgress,
    loaded: partialText.length,
    partialText,
  } as HttpDownloadProgressEvent);
}

function jsonLines(records: unknown[]): string {
  return `${records.map((record) => JSON.stringify(record)).join('\n')}\n`;
}
