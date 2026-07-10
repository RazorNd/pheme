import express, { type Request, type Response } from 'express';
import { listAssistantResponseNames } from './assistant-responses.mts';
import { ndjson } from './ndjson.mts';
import { mockState } from './state.mts';
import type {
  AssistantResponseSource,
  ChatMockBehavior,
  ChatMockBehaviorPatch,
  ChatMockDelays,
  ErrorResponse,
  SendMessageRequest,
} from './types.mts';

const defaultLimit = 100;

export function createMockApp() {
  const app = express();

  app.use(express.json());
  app.use(ndjson());
  app.use(express.urlencoded({ extended: false }));

  app.get('/api/csrf', (_request, response) => {
    response.setHeader('Set-Cookie', `XSRF-TOKEN=mock-xsrf-token; Path=/; SameSite=Lax`);
    response.status(200).end();
  });

  app.post('/api/login', (_request, response) => {
    response.setHeader('Set-Cookie', `SESSION=mock-session; Path=/; HttpOnly; SameSite=Lax`);
    response.json({ code: 'authenticated', message: 'Authenticated.' });
  });

  app.post('/api/logout', (_request, response) => {
    response.setHeader('Set-Cookie', `SESSION=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
    response.status(204).end();
  });

  app.get('/api/chats', (request, response) => {
    response.json({ items: mockState.listChats(readLimit(request)) });
  });

  app.post('/api/chats', (request, response) => {
    const content = readMessageContent(request.body);

    if (!content) {
      sendError(response, 400, 'bad_request', 'Request body must include non-empty content.');
      return;
    }

    response.ndjson(mockState.createChatStream(content));
  });

  app.delete('/api/chats/:chatId', (request, response) => {
    if (!mockState.deleteChat(request.params.chatId)) {
      sendError(response, 404, 'not_found', 'Chat not found.');
      return;
    }

    response.status(204).end();
  });

  app.get('/api/chats/:chatId/messages', (request, response) => {
    const messages = mockState.listMessages(request.params.chatId);

    if (!messages) {
      sendError(response, 404, 'not_found', 'Chat not found.');
      return;
    }

    response.json({ items: messages });
  });

  app.post('/api/chats/:chatId/messages', (request, response) => {
    const content = readMessageContent(request.body);

    if (!content) {
      sendError(response, 400, 'bad_request', 'Request body must include non-empty content.');
      return;
    }

    const events = mockState.sendMessageStream(request.params.chatId, content);

    if (!events) {
      sendError(response, 404, 'not_found', 'Chat not found.');
      return;
    }

    response.ndjson(events);
  });

  app.get('/api/mock/assistant-responses', (_request, response) => {
    response.json({ items: listAssistantResponseNames() });
  });

  app.get('/api/mock/default-behavior', (_request, response) => {
    response.json(mockState.getDefaultNewChatBehavior());
  });

  app.put('/api/mock/default-behavior', (request, response) => {
    const behaviorPatch = readBehaviorPatch(request.body);

    if (!behaviorPatch) {
      sendError(response, 400, 'bad_request', 'Invalid mock behavior patch.');
      return;
    }

    response.json(mockState.setDefaultNewChatBehavior(behaviorPatch));
  });

  app.get('/api/mock/chats/:chatId/behavior', (request, response) => {
    if (!mockState.getChat(request.params.chatId)) {
      sendError(response, 404, 'not_found', 'Chat not found.');
      return;
    }

    response.json(mockState.getChatBehavior(request.params.chatId));
  });

  app.put('/api/mock/chats/:chatId/behavior', (request, response) => {
    const behaviorPatch = readBehaviorPatch(request.body);

    if (!behaviorPatch) {
      sendError(response, 400, 'bad_request', 'Invalid mock behavior patch.');
      return;
    }

    const savedBehavior = mockState.setChatBehavior(request.params.chatId, behaviorPatch);

    if (!savedBehavior) {
      sendError(response, 404, 'not_found', 'Chat not found.');
      return;
    }

    response.json(savedBehavior);
  });

  app.post('/api/mock/reset', (_request, response) => {
    mockState.reset();
    response.json({ code: 'reset', message: 'Mock state was reset.' });
  });

  app.use((_request, response) => {
    sendError(response, 404, 'not_found', 'Endpoint not found.');
  });

  return app;
}

function readLimit(request: Request): number {
  const rawLimit = request.query['limit'];
  const parsedLimit = typeof rawLimit === 'string' ? Number(rawLimit) : defaultLimit;

  if (!Number.isInteger(parsedLimit)) {
    return defaultLimit;
  }

  return Math.min(Math.max(parsedLimit, 1), defaultLimit);
}

function readMessageContent(body: unknown): string | null {
  if (!isRecord(body)) {
    return null;
  }

  const requestBody = body as SendMessageRequest;

  if (typeof requestBody.content !== 'string') {
    return null;
  }

  const content = requestBody.content.trim();
  return content.length > 0 && content.length <= 20_000 ? content : null;
}

function readBehaviorPatch(body: unknown): ChatMockBehaviorPatch | null {
  if (!isRecord(body)) {
    return null;
  }

  const value = body as Partial<ChatMockBehavior>;

  if (
    (value.delays !== undefined && !isValidDelaysPatch(value.delays)) ||
    (value.response !== undefined && !isValidResponseSource(value.response)) ||
    (value.failAfterEvents !== undefined && !isValidFailAfterEvents(value.failAfterEvents)) ||
    (value.errorCode !== undefined && !isValidNonEmptyString(value.errorCode)) ||
    (value.errorMessage !== undefined && !isValidNonEmptyString(value.errorMessage)) ||
    (value.tokenMinLength !== undefined && !isValidTokenLength(value.tokenMinLength)) ||
    (value.tokenMaxLength !== undefined && !isValidTokenLength(value.tokenMaxLength))
  ) {
    return null;
  }

  return value as ChatMockBehaviorPatch;
}

function isValidDelays(value: unknown): value is ChatMockDelays {
  if (!isRecord(value)) {
    return false;
  }

  return [
    value['chatCreatedMs'],
    value['userMessageSavedMs'],
    value['assistantMessageStartedMs'],
    value['chunkMs'],
    value['toolCallMs'],
    value['toolResultMs'],
    value['assistantMessageCompletedMs'],
    value['errorMs'],
  ].every(isNonNegativeFiniteNumber);
}

function isValidDelaysPatch(value: unknown): value is Partial<ChatMockDelays> {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isOptionalNonNegativeFiniteNumber(value['chatCreatedMs']) &&
    isOptionalNonNegativeFiniteNumber(value['userMessageSavedMs']) &&
    isOptionalNonNegativeFiniteNumber(value['assistantMessageStartedMs']) &&
    isOptionalNonNegativeFiniteNumber(value['chunkMs']) &&
    isOptionalNonNegativeFiniteNumber(value['toolCallMs']) &&
    isOptionalNonNegativeFiniteNumber(value['toolResultMs']) &&
    isOptionalNonNegativeFiniteNumber(value['assistantMessageCompletedMs']) &&
    isOptionalNonNegativeFiniteNumber(value['errorMs'])
  );
}

function isValidResponseSource(value: unknown): value is AssistantResponseSource {
  if (!isRecord(value) || typeof value['type'] !== 'string') {
    return false;
  }

  if (value['type'] === 'preset') {
    return typeof value['name'] === 'string' && value['name'].trim().length > 0;
  }

  if (value['type'] === 'custom') {
    return typeof value['content'] === 'string';
  }

  if (value['type'] === 'scripted') {
    if (!Array.isArray(value['content']) || !value['content'].every(isValidResponseBlock)) {
      return false;
    }

    const ids = value['content']
      .filter((block) => isRecord(block) && block['type'] === 'toolCall')
      .map((block) => block['toolCallId'])
      .filter((toolCallId): toolCallId is string => typeof toolCallId === 'string');
    return new Set(ids).size === ids.length;
  }

  return false;
}

function isValidResponseBlock(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  if (value['type'] === 'text') {
    return typeof value['text'] === 'string';
  }

  if (value['type'] !== 'toolCall') {
    return false;
  }

  const result = value['result'];
  return (
    (value['toolCallId'] === undefined || isValidNonEmptyString(value['toolCallId'])) &&
    isValidNonEmptyString(value['name']) &&
    isJsonValue(value['input']) &&
    isRecord(result) &&
    isJsonValue(result['content']) &&
    typeof result['isError'] === 'boolean'
  );
}

function isValidFailAfterEvents(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0);
}

function isJsonValue(value: unknown): boolean {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  ) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }

  return isRecord(value) && Object.values(value).every(isJsonValue);
}

function isValidTokenLength(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 100;
}

function isValidNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isOptionalNonNegativeFiniteNumber(value: unknown): value is number | undefined {
  return value === undefined || isNonNegativeFiniteNumber(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function sendError(response: Response, status: number, code: string, message: string): void {
  const body: ErrorResponse = { code, message };
  response.status(status).json(body);
}
