import { describe, expect, it } from 'vitest';
import { lastValueFrom, toArray } from 'rxjs';
import { MockState } from './state.mts';
import type { ChatMockBehaviorPatch } from './types.mts';

const chatId = 'chat_00000000-0000-4000-8000-000000000040';
const toolCallId = 'call_00000000-0000-4000-8000-000000000001';

const immediateBehavior: ChatMockBehaviorPatch = {
  delays: {
    chatCreatedMs: 0,
    userMessageSavedMs: 0,
    assistantMessageStartedMs: 0,
    chunkMs: 0,
    toolCallMs: 0,
    toolResultMs: 0,
    assistantMessageCompletedMs: 0,
    errorMs: 0,
  },
  tokenMinLength: 100,
  tokenMaxLength: 100,
};

describe('MockState assistant tool-call streaming', () => {
  it('streams and persists ordered text, tool call, result, and trailing text', async () => {
    const state = new MockState();
    state.setChatBehavior(chatId, {
      ...immediateBehavior,
      response: {
        type: 'scripted',
        content: [
          { type: 'text', text: 'Checking.' },
          {
            type: 'toolCall',
            toolCallId,
            name: 'Read',
            input: { filePath: '/project/mock/types.mts' },
            result: { content: 'export interface Message {}', isError: false },
          },
          { type: 'text', text: ' Done.' },
        ],
      },
    });

    const stream = state.sendMessageStream(chatId, 'Inspect the contract');
    expect(stream).toBeDefined();
    const events = await lastValueFrom(stream!.pipe(toArray()));

    expect(events.map(({ type }) => type)).toEqual([
      'user.message.saved',
      'chat.updated',
      'assistant.message.started',
      'assistant.message.text.delta',
      'assistant.message.tool.call',
      'assistant.message.tool.result',
      'assistant.message.text.delta',
      'assistant.message.completed',
      'chat.updated',
    ]);

    const assistantMessage = state.listMessages(chatId)?.at(-1);
    expect(assistantMessage).toMatchObject({
      role: 'assistant',
      content: [
        { type: 'text', text: 'Checking.' },
        {
          type: 'toolCall',
          toolCallId,
          name: 'Read',
          input: { filePath: '/project/mock/types.mts' },
          status: 'completed',
          result: { content: 'export interface Message {}', isError: false },
        },
        { type: 'text', text: ' Done.' },
      ],
    });
  });

  it('cancels a running tool call when the stream fails before its result', async () => {
    const state = new MockState();
    state.setChatBehavior(chatId, {
      ...immediateBehavior,
      failAfterEvents: 1,
      response: {
        type: 'scripted',
        content: [
          {
            type: 'toolCall',
            toolCallId,
            name: 'Read',
            input: { filePath: '/project/mock/types.mts' },
            result: { content: 'unreachable result', isError: false },
          },
        ],
      },
    });

    const stream = state.sendMessageStream(chatId, 'Interrupt the tool');
    expect(stream).toBeDefined();
    const events = await lastValueFrom(stream!.pipe(toArray()));

    expect(events.map(({ type }) => type)).toEqual([
      'user.message.saved',
      'chat.updated',
      'assistant.message.started',
      'assistant.message.tool.call',
      'error',
    ]);
    expect(state.listMessages(chatId)?.at(-1)).toMatchObject({
      role: 'assistant',
      content: [
        {
          type: 'toolCall',
          toolCallId,
          status: 'cancelled',
        },
      ],
    });
  });
});
