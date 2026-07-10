import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createMockApp } from './app.mts';
import { mockState } from './state.mts';

const chatId = 'chat_00000000-0000-4000-8000-000000000040';
let server: Server | undefined;

afterEach(async () => {
  mockState.reset();

  if (server) {
    await new Promise<void>((resolve, reject) =>
      server!.close((error) => (error ? reject(error) : resolve())),
    );
    server = undefined;
  }
});

describe('mock behavior API', () => {
  it('accepts a scripted tool-call response and streams the configured events', async () => {
    server = createMockApp().listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server!.once('listening', resolve));
    const address = server.address();

    if (!address || typeof address === 'string') {
      throw new Error('Expected the mock server to listen on a TCP port.');
    }

    const baseUrl = `http://127.0.0.1:${address.port}/api`;
    const behaviorResponse = await fetch(`${baseUrl}/mock/chats/${chatId}/behavior`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        delays: {
          userMessageSavedMs: 0,
          assistantMessageStartedMs: 0,
          chunkMs: 0,
          toolCallMs: 0,
          toolResultMs: 0,
          assistantMessageCompletedMs: 0,
        },
        response: {
          type: 'scripted',
          content: [
            {
              type: 'toolCall',
              name: 'Read',
              input: { filePath: '/project/mock/types.mts' },
              result: { content: 'file content', isError: false },
            },
          ],
        },
      }),
    });

    expect(behaviorResponse.status).toBe(200);
    await expect(behaviorResponse.json()).resolves.toMatchObject({
      response: { type: 'scripted' },
    });

    const streamResponse = await fetch(`${baseUrl}/chats/${chatId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Inspect the file' }),
    });
    const events = (await streamResponse.text())
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as { type: string });

    expect(events.map(({ type }) => type)).toContain('assistant.message.tool.call');
    expect(events.map(({ type }) => type)).toContain('assistant.message.tool.result');

    const messagesResponse = await fetch(`${baseUrl}/chats/${chatId}/messages`);
    const messages = (await messagesResponse.json()) as {
      items: Array<{ role: string; content: unknown }>;
    };
    expect(messages.items.at(-1)).toMatchObject({
      role: 'assistant',
      content: [
        {
          type: 'toolCall',
          name: 'Read',
          status: 'completed',
          result: { content: 'file content', isError: false },
        },
      ],
    });
  });
});
