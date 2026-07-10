export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview?: string;
}

interface BaseMessage {
  id: string;
  chatId: string;
  createdAt: string;
}

export interface UserMessage extends BaseMessage {
  role: 'user';
  content: string;
}

export interface AssistantTextBlock {
  type: 'text';
  text: string;
}

export interface AssistantToolResult {
  content: JsonValue;
  isError: boolean;
}

export interface AssistantToolCallBlock {
  type: 'toolCall';
  toolCallId: string;
  name: string;
  input: JsonValue;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  result?: AssistantToolResult;
}

export type AssistantContentBlock = AssistantTextBlock | AssistantToolCallBlock;

export interface AssistantMessage extends BaseMessage {
  role: 'assistant';
  content: AssistantContentBlock[];
}

export type Message = UserMessage | AssistantMessage;

export interface ListResponse<T> {
  items: T[];
}

export interface StatusResponse {
  code: string;
  message: string;
}

export interface ErrorResponse {
  code: string;
  message: string;
}

export interface SendMessageRequest {
  content?: unknown;
}

export interface ChatMockDelays {
  chatCreatedMs: number;
  userMessageSavedMs: number;
  assistantMessageStartedMs: number;
  chunkMs: number;
  toolCallMs: number;
  toolResultMs: number;
  assistantMessageCompletedMs: number;
  errorMs: number;
}

export interface AssistantResponseTextBlock {
  type: 'text';
  text: string;
}

export interface AssistantResponseToolCallBlock {
  type: 'toolCall';
  toolCallId?: string;
  name: string;
  input: JsonValue;
  result: AssistantToolResult;
}

export type AssistantResponseBlock = AssistantResponseTextBlock | AssistantResponseToolCallBlock;

export type AssistantResponseSource =
  | { type: 'preset'; name: string }
  | { type: 'custom'; content: string }
  | { type: 'scripted'; content: AssistantResponseBlock[] };

export interface ChatMockBehavior {
  delays: ChatMockDelays;
  response: AssistantResponseSource;
  failAfterEvents: number | null;
  errorCode: string;
  errorMessage: string;
  tokenMinLength: number;
  tokenMaxLength: number;
}

export type ChatMockBehaviorPatch = Partial<
  Omit<ChatMockBehavior, 'delays'> & { delays: Partial<ChatMockDelays> }
>;

export interface ChatCreatedEvent {
  type: 'chat.created';
  chat: Chat;
}

export interface ChatUpdatedEvent {
  type: 'chat.updated';
  chat: Chat;
}

export interface UserMessageSavedEvent {
  type: 'user.message.saved';
  messageId: string;
}

export interface AssistantMessageStartedEvent {
  type: 'assistant.message.started';
  messageId: string;
}

export interface AssistantTextDeltaEvent {
  type: 'assistant.message.text.delta';
  content: string;
}

export interface AssistantToolCallEvent {
  type: 'assistant.message.tool.call';
  toolCallId: string;
  name: string;
  input: JsonValue;
}

export interface AssistantToolResultEvent {
  type: 'assistant.message.tool.result';
  toolCallId: string;
  result: AssistantToolResult;
}

export interface AssistantMessageCompletedEvent {
  type: 'assistant.message.completed';
}

export interface StreamErrorEvent {
  type: 'error';
  code: string;
  message: string;
}

export type ChatStreamEvent =
  | ChatUpdatedEvent
  | UserMessageSavedEvent
  | AssistantMessageStartedEvent
  | AssistantTextDeltaEvent
  | AssistantToolCallEvent
  | AssistantToolResultEvent
  | AssistantMessageCompletedEvent
  | StreamErrorEvent;

export type CreateChatStreamEvent = ChatCreatedEvent | ChatStreamEvent;

export type StreamEvent = CreateChatStreamEvent | ChatStreamEvent;
