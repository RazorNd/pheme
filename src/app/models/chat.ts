export interface Message {
  author: 'assistant' | 'user';
  text: string;
}

export interface Chat {
  id: number;
  title: string;
  messages: Message[];
}

export type ChatSummary = Omit<Chat, 'messages'>;
