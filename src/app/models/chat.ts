export interface Message {
  author: 'assistant' | 'user';
  text: string;
}

export interface ChatSummary {
  id: string;
  title: string;
}
