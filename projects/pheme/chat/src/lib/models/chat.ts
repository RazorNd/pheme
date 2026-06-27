export type Message = AssistantMessage | UserMessage;

export interface AssistantMessage {
  author: 'assistant';
  id: string;
  status: 'complete' | 'failed' | 'generating';
  text: string;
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
