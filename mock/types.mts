export type MessageRole = 'assistant' | 'user';

export interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview?: string;
}

export interface Message {
  id: string;
  chatId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}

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
  assistantMessageCompletedMs: number;
  errorMs: number;
}

export type AssistantResponseSource =
  | { type: 'preset'; name: string }
  | { type: 'custom'; content: string };

export interface ChatMockBehavior {
  delays: ChatMockDelays;
  response: AssistantResponseSource;
  failAfterChunks: number | null;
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

export interface AssistantMessageDeltaEvent {
  type: 'assistant.message.delta';
  content: string;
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
  | AssistantMessageDeltaEvent
  | AssistantMessageCompletedEvent
  | StreamErrorEvent;

export type CreateChatStreamEvent = ChatCreatedEvent | ChatStreamEvent;

export type StreamEvent = CreateChatStreamEvent | ChatStreamEvent;
