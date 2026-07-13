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

type Behavior = z.infer<typeof behaviorSchema>;
type Chat = z.infer<typeof chatSchema>;
type Message = z.infer<typeof messageSchema>;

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
  async () => {
    const behavior = behaviorSchema.parse(await getJson('/mock/default-behavior'));
    return toStructuredResult(behavior, createMockStatusSummary(behavior));
  },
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
    const result = listChatsOutputSchema.parse(await getJson(`/chats${query}`));
    return toStructuredResult(result, createChatListSummary(result.items));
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
  async ({ chatId }) => {
    const result = listMessagesOutputSchema.parse(
      await getJson(`/chats/${encodeURIComponent(chatId)}/messages`),
    );
    return toStructuredResult(result, createMessageListSummary(chatId, result.items));
  },
);

server.registerTool(
  'list_assistant_responses',
  {
    title: 'List assistant response presets',
    description: 'Lists markdown response presets available to streaming behavior configuration.',
    outputSchema: listAssistantResponsesOutputSchema,
  },
  async () => {
    const result = listAssistantResponsesOutputSchema.parse(
      await getJson('/mock/assistant-responses'),
    );
    return toStructuredResult(result, createPresetListSummary(result.items));
  },
);

server.registerTool(
  'get_default_behavior',
  {
    title: 'Get default behavior',
    description: 'Gets behavior used for future newly created chats.',
    outputSchema: behaviorSchema,
  },
  async () => {
    const behavior = behaviorSchema.parse(await getJson('/mock/default-behavior'));
    return toStructuredResult(behavior, createDefaultBehaviorSummary(behavior));
  },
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
  async ({ behaviorPatch }) => {
    const behavior = behaviorSchema.parse(await putJson('/mock/default-behavior', behaviorPatch));
    return toStructuredResult(behavior, createDefaultBehaviorUpdatedSummary(behavior));
  },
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
  async ({ chatId }) => {
    const behavior = behaviorSchema.parse(
      await getJson(`/mock/chats/${encodeURIComponent(chatId)}/behavior`),
    );
    return toStructuredResult(behavior, createChatBehaviorSummary(chatId, behavior));
  },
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
  async ({ chatId, behaviorPatch }) => {
    const behavior = behaviorSchema.parse(
      await putJson(`/mock/chats/${encodeURIComponent(chatId)}/behavior`, behaviorPatch),
    );
    return toStructuredResult(behavior, createChatBehaviorUpdatedSummary(chatId, behavior));
  },
);

server.registerTool(
  'reset_mock_state',
  {
    title: 'Reset mock state',
    description: 'Resets chats and behavior configuration in the running mock REST API.',
    outputSchema: resetOutputSchema,
  },
  async () => {
    const result = resetOutputSchema.parse(await postJson('/mock/reset'));
    return toStructuredResult(result, `## Mock state reset\n\n${result.message}`);
  },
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

function toStructuredResult<T extends Record<string, unknown>>(structuredContent: T, text: string) {
  return {
    structuredContent,
    content: [
      {
        type: 'text' as const,
        text,
      },
    ],
  };
}

function createMockStatusSummary(behavior: Behavior): string {
  return `## Mock server is available\n\n${createBehaviorDetails(behavior)}`;
}

function createChatListSummary(chats: Chat[]): string {
  if (chats.length === 0) {
    return '## Chats\n\nNo chats found.';
  }

  return ['## Chats', '', ...chats.map(createChatSummary)].join('\n');
}

function createMessageListSummary(chatId: string, messages: Message[]): string {
  if (messages.length === 0) {
    return `## Messages for \`${chatId}\`\n\nNo messages found.`;
  }

  return ['## Messages', `Chat: \`${chatId}\``, '', ...messages.map(createMessageSummary)].join(
    '\n',
  );
}

function createPresetListSummary(presets: string[]): string {
  return presets.length === 0
    ? '## Assistant response presets\n\nNo presets available.'
    : ['## Assistant response presets', '', ...presets.map((preset) => `- \`${preset}\``)].join(
        '\n',
      );
}

function createDefaultBehaviorSummary(behavior: Behavior): string {
  return `## Default behavior for new chats\n\n${createBehaviorDetails(behavior)}`;
}

function createDefaultBehaviorUpdatedSummary(behavior: Behavior): string {
  return `## Default behavior updated\n\n${createBehaviorDetails(behavior)}`;
}

function createChatBehaviorSummary(chatId: string, behavior: Behavior): string {
  return `## Behavior for chat \`${chatId}\`\n\n${createBehaviorDetails(behavior)}`;
}

function createChatBehaviorUpdatedSummary(chatId: string, behavior: Behavior): string {
  return `## Behavior updated for chat \`${chatId}\`\n\n${createBehaviorDetails(behavior)}`;
}

function createChatSummary(chat: Chat): string {
  const preview = chat.lastMessagePreview ? `\n  ${chat.lastMessagePreview}` : '';
  return `- **${chat.title}**\n  \`${chat.id}\`${preview}`;
}

function createMessageSummary(message: Message): string {
  if (message.role === 'user') {
    return `- **User:** ${message.content}`;
  }

  const textBlocks = message.content.filter((block) => block.type === 'text');
  const toolCalls = message.content.filter((block) => block.type === 'toolCall');
  const text = textBlocks.map((block) => block.text).join(' ');
  const tools = toolCalls.map((block) => `\`${block.name}\``).join(', ');
  const details = [text, tools && `Tools: ${tools}`].filter(Boolean).join('\n  ');

  return `- **Assistant:** ${details || 'No content'}`;
}

function createBehaviorDetails(behavior: Behavior): string {
  const response =
    behavior.response.type === 'preset'
      ? `Preset \`${behavior.response.name}\``
      : behavior.response.type === 'custom'
        ? 'Custom response'
        : `Scripted response with ${behavior.response.content.length} blocks`;
  const failure =
    behavior.failAfterEvents === null
      ? 'Disabled'
      : `After ${behavior.failAfterEvents} events (\`${behavior.errorCode}\`)`;

  return [
    `- **Response:** ${response}`,
    `- **Token length:** ${behavior.tokenMinLength}-${behavior.tokenMaxLength}`,
    `- **Failure simulation:** ${failure}`,
  ].join('\n');
}
