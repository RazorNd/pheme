import { TestBed } from '@angular/core/testing';
import { defer, EMPTY } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import type { ChatSummary, Message } from '@pheme-ai/chat';
import { ChatClient } from '@pheme-ai/chat';
import { ChatStore } from '@pheme-ai/chat';
import { Mock } from 'vitest';

describe('ChatStore', () => {
  const client = {
    createChat: vi.fn() as Mock<ChatClient['createChat']>,
    loadChats: vi.fn(() => EMPTY) as Mock<ChatClient['loadChats']>,
    loadMessages: vi.fn(() => EMPTY) as Mock<ChatClient['loadMessages']>,
    sendMessage: vi.fn() as Mock<ChatClient['sendMessage']>,
  };

  let scheduler: TestScheduler;
  let store: ChatStore;

  beforeEach(() => {
    scheduler = new TestScheduler((actual, expected) => {
      expect(actual).toEqual(expected);
    });
    TestBed.configureTestingModule({
      providers: [{ provide: ChatClient, useValue: client }],
    });

    store = TestBed.inject(ChatStore);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetAllMocks();
    TestBed.resetTestingModule();
  });

  it('loads chats and prepends newly created chats', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadChats.mockReturnValue(
        cold('--a|', {
          a: [{ id: 'chat-1', title: 'Existing chat', createdAt: '', updatedAt: '' }],
        }),
      );
      client.createChat.mockReturnValue(
        cold('--ab|', {
          a: { type: 'chat.created', chat: createApiChat('chat-2', 'New chat') },
          b: { type: 'user.message.saved', messageId: 'user-2' },
        }),
      );
      mockRandomIds('user-2');

      scheduler.schedule(() => store.createChat('Hello').subscribe(), 3);

      expectObservable(store.loadChats()).toBe('--a--b', {
        a: [{ id: 'chat-1', title: 'Existing chat' } satisfies ChatSummary],
        b: [
          { id: 'chat-2', title: 'New chat' },
          { id: 'chat-1', title: 'Existing chat' },
        ] satisfies ChatSummary[],
      });
    });
  });

  it('updates and moves chats when chat.updated arrives', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadChats.mockReturnValue(
        cold('--a|', {
          a: [createApiChat('chat-1', 'Existing chat'), createApiChat('chat-2', 'Older chat')],
        }),
      );
      client.sendMessage.mockReturnValue(
        cold('--ab|', {
          a: { type: 'user.message.saved', messageId: 'user-1' },
          b: { type: 'chat.updated', chat: createApiChat('chat-2', 'Updated chat') },
        }),
      );
      mockRandomIds('user-1');

      scheduler.schedule(() => store.sendMessage('chat-2', 'Hi'), 3);

      expectObservable(store.loadChats()).toBe('--a---b', {
        a: [
          { id: 'chat-1', title: 'Existing chat' },
          { id: 'chat-2', title: 'Older chat' },
        ] satisfies ChatSummary[],
        b: [
          { id: 'chat-2', title: 'Updated chat' },
          { id: 'chat-1', title: 'Existing chat' },
        ] satisfies ChatSummary[],
      });
    });
  });

  it('loads existing messages with saved and complete states', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadMessages.mockReturnValue(
        cold('--a|', {
          a: [
            {
              id: 'user-1',
              chatId: 'chat-1',
              role: 'user',
              content: 'Hello',
              createdAt: '',
            },
            {
              id: 'assistant-1',
              chatId: 'chat-1',
              role: 'assistant',
              content: [
                { type: 'text', text: 'I will check. ' },
                {
                  type: 'toolCall',
                  toolCallId: 'call-1',
                  name: 'Read',
                  input: { filePath: '/project/file.ts' },
                  status: 'completed',
                  result: { content: 'file content', isError: false },
                },
                { type: 'text', text: 'Hi there' },
              ],
              createdAt: '',
            },
          ],
        }),
      );

      expectObservable(store.loadMessages('chat-1')).toBe('a-b', {
        a: [],
        b: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hello' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'complete',
            content: [
              { type: 'text', text: 'I will check. ' },
              {
                type: 'toolCall',
                toolCallId: 'call-1',
                name: 'Read',
                input: { filePath: '/project/file.ts' },
                status: 'completed',
                result: { content: 'file content', isError: false },
              },
              { type: 'text', text: 'Hi there' },
            ],
          },
        ] satisfies Message[],
      });

      scheduler.flush();

      expect(client.loadMessages).toHaveBeenCalledOnce();
      expect(client.loadMessages).toHaveBeenCalledWith('chat-1');
    });
  });

  it('tracks a sent message from pending to saved and assistant completion', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadMessages.mockReturnValue(cold('|', { a: [] }));
      client.sendMessage.mockReturnValue(
        cold('--abcdef|', {
          a: { type: 'user.message.saved', messageId: 'user-1' },
          b: { type: 'assistant.message.started', messageId: 'assistant-1' },
          c: { type: 'assistant.message.text.delta', content: 'Hello' },
          d: {
            type: 'assistant.message.tool.call',
            toolCallId: 'call-1',
            name: 'Read',
            input: { filePath: '/project/file.ts' },
          },
          e: {
            type: 'assistant.message.tool.result',
            toolCallId: 'call-1',
            result: { content: 'file content', isError: false },
          },
          f: { type: 'assistant.message.completed' },
        }),
      );
      mockRandomIds('user-1');

      scheduler.schedule(() => store.sendMessage('chat-1', 'Hi'), 1);

      expectObservable(store.loadMessages('chat-1')).toBe('ab-cdefgh', {
        a: [],
        b: [{ id: 'pending-user-1', author: 'user', status: 'pending', text: 'Hi' }],
        c: [{ id: 'user-1', author: 'user', status: 'saved', text: 'Hi' }],
        d: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          { id: 'assistant-1', author: 'assistant', status: 'generating', content: [] },
        ],
        e: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'generating',
            content: [{ type: 'text', text: 'Hello' }],
          },
        ],
        f: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'generating',
            content: [
              { type: 'text', text: 'Hello' },
              {
                type: 'toolCall',
                toolCallId: 'call-1',
                name: 'Read',
                input: { filePath: '/project/file.ts' },
                status: 'running',
              },
            ],
          },
        ],
        g: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'generating',
            content: [
              { type: 'text', text: 'Hello' },
              {
                type: 'toolCall',
                toolCallId: 'call-1',
                name: 'Read',
                input: { filePath: '/project/file.ts' },
                status: 'completed',
                result: { content: 'file content', isError: false },
              },
            ],
          },
        ],
        h: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'complete',
            content: [
              { type: 'text', text: 'Hello' },
              {
                type: 'toolCall',
                toolCallId: 'call-1',
                name: 'Read',
                input: { filePath: '/project/file.ts' },
                status: 'completed',
                result: { content: 'file content', isError: false },
              },
            ],
          },
        ],
      });

      scheduler.flush();

      expect(client.sendMessage).toHaveBeenCalledOnce();
      expect(client.sendMessage).toHaveBeenCalledWith('chat-1', 'Hi');
    });
  });

  it('keeps a pending sent message when loaded messages arrive later', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadMessages.mockReturnValue(cold('---a|', { a: [] }));
      client.sendMessage.mockReturnValue(
        cold('----a|', {
          a: { type: 'user.message.saved', messageId: 'user-1' },
        }),
      );
      mockRandomIds('user-1');

      scheduler.schedule(() => store.sendMessage('chat-1', 'Hi'), 1);

      expectObservable(store.loadMessages('chat-1')).toBe('ab-b-c', {
        a: [],
        b: [{ id: 'pending-user-1', author: 'user', status: 'pending', text: 'Hi' }],
        c: [{ id: 'user-1', author: 'user', status: 'saved', text: 'Hi' }],
      });

      scheduler.flush();

      expect(client.loadMessages).toHaveBeenCalledOnce();
      expect(client.sendMessage).toHaveBeenCalledOnce();
    });
  });

  it('correlates overlapping sends by pending message id', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadMessages.mockReturnValue(cold('|', { a: [] }));
      client.sendMessage
        .mockReturnValueOnce(
          cold('---a|', {
            a: { type: 'user.message.saved', messageId: 'user-a' },
          }),
        )
        .mockReturnValueOnce(
          cold('-a|', {
            a: { type: 'user.message.saved', messageId: 'user-b' },
          }),
        );
      mockRandomIds('a', 'b');

      scheduler.schedule(() => store.sendMessage('chat-1', 'First'), 1);
      scheduler.schedule(() => store.sendMessage('chat-1', 'Second'), 2);

      expectObservable(store.loadMessages('chat-1')).toBe('abcde', {
        a: [],
        b: [{ id: 'pending-a', author: 'user', status: 'pending', text: 'First' }],
        c: [
          { id: 'pending-a', author: 'user', status: 'pending', text: 'First' },
          { id: 'pending-b', author: 'user', status: 'pending', text: 'Second' },
        ],
        d: [
          { id: 'pending-a', author: 'user', status: 'pending', text: 'First' },
          { id: 'user-b', author: 'user', status: 'saved', text: 'Second' },
        ],
        e: [
          { id: 'user-a', author: 'user', status: 'saved', text: 'First' },
          { id: 'user-b', author: 'user', status: 'saved', text: 'Second' },
        ],
      });

      scheduler.flush();

      expect(client.sendMessage).toHaveBeenCalledTimes(2);
      expect(client.sendMessage).toHaveBeenNthCalledWith(1, 'chat-1', 'First');
      expect(client.sendMessage).toHaveBeenNthCalledWith(2, 'chat-1', 'Second');
    });
  });

  it('marks the pending user message failed when the send request fails', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadMessages.mockReturnValue(cold('|', { a: [] }));
      client.sendMessage.mockReturnValue(cold('--#'));
      mockRandomIds('user-1');

      scheduler.schedule(() => store.sendMessage('chat-1', 'This fails'), 1);

      expectObservable(store.loadMessages('chat-1')).toBe('ab-c', {
        a: [],
        b: [{ id: 'pending-user-1', author: 'user', status: 'pending', text: 'This fails' }],
        c: [{ id: 'pending-user-1', author: 'user', status: 'failed', text: 'This fails' }],
      });

      scheduler.flush();

      expect(client.sendMessage).toHaveBeenCalledOnce();
      expect(client.sendMessage).toHaveBeenCalledWith('chat-1', 'This fails');
    });
  });

  it('cancels running tool calls when the stream returns a terminal error', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.loadMessages.mockReturnValue(cold('|', { a: [] }));
      client.sendMessage.mockReturnValue(
        cold('--abcd|', {
          a: { type: 'user.message.saved', messageId: 'user-1' },
          b: { type: 'assistant.message.started', messageId: 'assistant-1' },
          c: {
            type: 'assistant.message.tool.call',
            toolCallId: 'call-1',
            name: 'Read',
            input: { filePath: '/project/file.ts' },
          },
          d: { type: 'error', code: 'generation_failed', message: 'Generation failed' },
        }),
      );
      mockRandomIds('user-1');

      scheduler.schedule(() => store.sendMessage('chat-1', 'Hi'), 1);

      expectObservable(store.loadMessages('chat-1')).toBe('ab-cdef', {
        a: [],
        b: [{ id: 'pending-user-1', author: 'user', status: 'pending', text: 'Hi' }],
        c: [{ id: 'user-1', author: 'user', status: 'saved', text: 'Hi' }],
        d: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          { id: 'assistant-1', author: 'assistant', status: 'generating', content: [] },
        ],
        e: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'generating',
            content: [
              {
                type: 'toolCall',
                toolCallId: 'call-1',
                name: 'Read',
                input: { filePath: '/project/file.ts' },
                status: 'running',
              },
            ],
          },
        ],
        f: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Hi' },
          {
            id: 'assistant-1',
            author: 'assistant',
            status: 'failed',
            content: [
              {
                type: 'toolCall',
                toolCallId: 'call-1',
                name: 'Read',
                input: { filePath: '/project/file.ts' },
                status: 'cancelled',
              },
            ],
          },
        ],
      });

      scheduler.flush();

      expect(client.sendMessage).toHaveBeenCalledOnce();
      expect(client.sendMessage).toHaveBeenCalledWith('chat-1', 'Hi');
    });
  });

  it('creates a new chat and replays the pending user message into its message stream', () => {
    scheduler.run(({ cold, expectObservable }) => {
      client.createChat.mockReturnValue(
        cold('--ab----c|', {
          a: { type: 'chat.created', chat: createApiChat('chat-1', 'Created chat') },
          b: { type: 'user.message.saved', messageId: 'user-1' },
          c: { type: 'assistant.message.started', messageId: 'assistant-1' },
        }),
      );
      mockRandomIds('user-1');

      scheduler.schedule(() => store.createChat('Start chat').subscribe(), 1);

      expectObservable(
        defer(() => store.loadMessages('chat-1')),
        '----^',
      ).toBe('----(abc)d', {
        a: [],
        b: [{ id: 'pending-user-1', author: 'user', status: 'pending', text: 'Start chat' }],
        c: [{ id: 'user-1', author: 'user', status: 'saved', text: 'Start chat' }],
        d: [
          { id: 'user-1', author: 'user', status: 'saved', text: 'Start chat' },
          { id: 'assistant-1', author: 'assistant', status: 'generating', content: [] },
        ],
      });

      scheduler.flush();

      expect(client.createChat).toHaveBeenCalledOnce();
      expect(client.createChat).toHaveBeenCalledWith('Start chat');
    });
  });
});

function mockRandomIds(...ids: string[]): void {
  let index = 0;

  vi.spyOn(crypto, 'randomUUID').mockImplementation(
    () => ids[index++] as `${string}-${string}-${string}-${string}-${string}`,
  );
}

function createApiChat(id: string, title: string) {
  return {
    id,
    title,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}
