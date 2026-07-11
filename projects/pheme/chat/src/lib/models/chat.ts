export type Message = AssistantMessage | UserMessage;

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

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

export interface AssistantMessage {
  author: 'assistant';
  content: AssistantContentBlock[];
  id: string;
  status: 'complete' | 'failed' | 'generating';
}

export interface UserMessage {
  author: 'user';
  id: string;
  status: 'failed' | 'pending' | 'saved';
  text: string;
}

export interface ChatSummary {
  id: string;
  title: string;
}
