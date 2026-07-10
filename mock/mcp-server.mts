import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import type { ChatMockBehaviorPatch } from './types.mts';

const mockApiBaseUrl = process.env['MOCK_API_BASE_URL'] ?? 'http://localhost:8080/api';

const delaysSchema = z.object({
  chatCreatedMs: z.number().nonnegative(),
  userMessageSavedMs: z.number().nonnegative(),
  assistantMessageStartedMs: z.number().nonnegative(),
  chunkMs: z.number().nonnegative(),
  toolCallMs: z.number().nonnegative(),
  toolResultMs: z.number().nonnegative(),
  assistantMessageCompletedMs: z.number().nonnegative(),
  errorMs: z.number().nonnegative(),
});

const toolResultSchema = z.object({
  content: z.json(),
  isError: z.boolean(),
});

const assistantResponseBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({
    type: z.literal('toolCall'),
    toolCallId: z.string().min(1).optional(),
    name: z.string().min(1),
    input: z.json(),
    result: toolResultSchema,
  }),
]);

const responseSourceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('preset'), name: z.string().min(1) }),
  z.object({ type: z.literal('custom'), content: z.string() }),
  z.object({ type: z.literal('scripted'), content: z.array(assistantResponseBlockSchema) }),
]);

const behaviorSchema = z.object({
  delays: delaysSchema,
  response: responseSourceSchema,
  failAfterEvents: z.number().int().nonnegative().nullable(),
  errorCode: z.string().min(1),
  errorMessage: z.string().min(1),
  tokenMinLength: z.number().int().positive().max(100),
  tokenMaxLength: z.number().int().positive().max(100),
});

const behaviorPatchSchema = behaviorSchema
  .omit({ delays: true })
  .partial()
  .extend({ delays: delaysSchema.partial().optional() });

const chatSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastMessagePreview: z.string().optional(),
});

const assistantContentBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({
    type: z.literal('toolCall'),
    toolCallId: z.string(),
    name: z.string(),
    input: z.json(),
    status: z.enum(['running', 'completed', 'failed', 'cancelled']),
    result: toolResultSchema.optional(),
  }),
]);

const messageBaseSchema = z.object({
  id: z.string(),
  chatId: z.string(),
  createdAt: z.string(),
});

const messageSchema = z.discriminatedUnion('role', [
  messageBaseSchema.extend({ role: z.literal('user'), content: z.string() }),
  messageBaseSchema.extend({
    role: z.literal('assistant'),
    content: z.array(assistantContentBlockSchema),
  }),
]);

const listChatsOutputSchema = z.object({ items: z.array(chatSchema) });
const listMessagesOutputSchema = z.object({ items: z.array(messageSchema) });
const listAssistantResponsesOutputSchema = z.object({ items: z.array(z.string()) });
const resetOutputSchema = z.object({ code: z.string(), message: z.string() });

const server = new McpServer({
  name: 'pheme-mock-server',
  version: '0.2.0',
});

server.registerTool(
  'get_mock_status',
  {
    title: 'Get mock server status',
    description: 'Checks that the REST mock server is reachable and returns its default behavior.',
    outputSchema: behaviorSchema,
  },
  async () => toStructuredResult(await getJson('/mock/default-behavior'), behaviorSchema),
);

server.registerTool(
  'list_chats',
  {
    title: 'List chats',
    description: 'Lists chat summaries from the running mock REST API.',
    inputSchema: {
      limit: z.number().int().positive().max(100).optional(),
    },
    outputSchema: listChatsOutputSchema,
  },
  async ({ limit }) => {
    const query = limit === undefined ? '' : `?limit=${limit}`;
    return toStructuredResult(await getJson(`/chats${query}`), listChatsOutputSchema);
  },
);

server.registerTool(
  'list_chat_messages',
  {
    title: 'List chat messages',
    description: 'Lists messages for a chat from the running mock REST API.',
    inputSchema: {
      chatId: z.string().min(1),
    },
    outputSchema: listMessagesOutputSchema,
  },
  async ({ chatId }) =>
    toStructuredResult(
      await getJson(`/chats/${encodeURIComponent(chatId)}/messages`),
      listMessagesOutputSchema,
    ),
);

server.registerTool(
  'list_assistant_responses',
  {
    title: 'List assistant response presets',
    description: 'Lists markdown response presets available to streaming behavior configuration.',
    outputSchema: listAssistantResponsesOutputSchema,
  },
  async () =>
    toStructuredResult(
      await getJson('/mock/assistant-responses'),
      listAssistantResponsesOutputSchema,
    ),
);

server.registerTool(
  'get_default_behavior',
  {
    title: 'Get default behavior',
    description: 'Gets behavior used for future newly created chats.',
    outputSchema: behaviorSchema,
  },
  async () => toStructuredResult(await getJson('/mock/default-behavior'), behaviorSchema),
);

server.registerTool(
  'set_default_behavior',
  {
    title: 'Set default behavior',
    description:
      'Patches behavior used for future newly created chats. Use a scripted response for ordered text, tool-call, and tool-result scenarios.',
    inputSchema: {
      behaviorPatch: behaviorPatchSchema,
    },
    outputSchema: behaviorSchema,
  },
  async ({ behaviorPatch }) =>
    toStructuredResult(await putJson('/mock/default-behavior', behaviorPatch), behaviorSchema),
);

server.registerTool(
  'get_chat_behavior',
  {
    title: 'Get chat behavior',
    description: 'Gets streaming behavior for an existing chat.',
    inputSchema: {
      chatId: z.string().min(1),
    },
    outputSchema: behaviorSchema,
  },
  async ({ chatId }) =>
    toStructuredResult(
      await getJson(`/mock/chats/${encodeURIComponent(chatId)}/behavior`),
      behaviorSchema,
    ),
);

server.registerTool(
  'set_chat_behavior',
  {
    title: 'Set chat behavior',
    description:
      'Patches streaming behavior for an existing chat. Use a scripted response for ordered text, tool-call, and tool-result scenarios.',
    inputSchema: {
      chatId: z.string().min(1),
      behaviorPatch: behaviorPatchSchema,
    },
    outputSchema: behaviorSchema,
  },
  async ({ chatId, behaviorPatch }) =>
    toStructuredResult(
      await putJson(`/mock/chats/${encodeURIComponent(chatId)}/behavior`, behaviorPatch),
      behaviorSchema,
    ),
);

server.registerTool(
  'reset_mock_state',
  {
    title: 'Reset mock state',
    description: 'Resets chats and behavior configuration in the running mock REST API.',
    outputSchema: resetOutputSchema,
  },
  async () => toStructuredResult(await postJson('/mock/reset'), resetOutputSchema),
);

await server.connect(new StdioServerTransport());

const getJson = async (path: string): Promise<unknown> => requestJson('GET', path);

async function postJson(path: string): Promise<unknown> {
  return requestJson('POST', path);
}

async function putJson(path: string, body: ChatMockBehaviorPatch): Promise<unknown> {
  return requestJson('PUT', path, body);
}

async function requestJson(method: string, path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(createMockApiUrl(path), {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  const responseBody = text.length > 0 ? parseJson(text) : null;

  if (!response.ok) {
    throw new Error(
      `Mock server request failed: ${method} ${path} returned ${response.status} ${response.statusText}. ${text}`,
    );
  }

  return responseBody;
}

function createMockApiUrl(path: string): URL {
  const normalizedBaseUrl = mockApiBaseUrl.endsWith('/') ? mockApiBaseUrl : `${mockApiBaseUrl}/`;
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;

  return new URL(normalizedPath, normalizedBaseUrl);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new Error(`Mock server returned invalid JSON: ${String(error)}`);
  }
}

function toStructuredResult<T extends z.ZodType<Record<string, unknown>>>(
  value: unknown,
  schema: T,
) {
  const structuredContent = schema.parse(value);

  return {
    structuredContent,
    content: [
      {
        type: 'text' as const,
        text: 'JSON result returned in structuredContent.',
      },
    ],
  };
}
