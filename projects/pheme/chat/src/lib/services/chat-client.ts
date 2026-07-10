import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CHAT_CONFIG } from '../chat-config';
import { parseJsonLines } from '../operators/parse-json-lines';

export type ApiJsonValue =
  | string
  | number
  | boolean
  | null
  | ApiJsonValue[]
  | { [key: string]: ApiJsonValue };

export interface ApiChat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview?: string;
}

interface ApiMessageBase {
  id: string;
  chatId: string;
  createdAt: string;
}

export interface ApiUserMessage extends ApiMessageBase {
  role: 'user';
  content: string;
}

export interface ApiAssistantTextBlock {
  type: 'text';
  text: string;
}

export interface ApiAssistantToolResult {
  content: ApiJsonValue;
  isError: boolean;
}

export interface ApiAssistantToolCallBlock {
  type: 'toolCall';
  toolCallId: string;
  name: string;
  input: ApiJsonValue;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  result?: ApiAssistantToolResult;
}

export type ApiAssistantContentBlock = ApiAssistantTextBlock | ApiAssistantToolCallBlock;

export interface ApiAssistantMessage extends ApiMessageBase {
  role: 'assistant';
  content: ApiAssistantContentBlock[];
}

export type ApiMessage = ApiUserMessage | ApiAssistantMessage;

interface ListResponse<T> {
  items: T[];
}

export type CreateChatStreamEvent = { type: 'chat.created'; chat: ApiChat } | ChatStreamEvent;

export type ChatStreamEvent =
  | { type: 'chat.updated'; chat: ApiChat }
  | { type: 'user.message.saved'; messageId: string }
  | { type: 'assistant.message.started'; messageId: string }
  | { type: 'assistant.message.text.delta'; content: string }
  | {
      type: 'assistant.message.tool.call';
      toolCallId: string;
      name: string;
      input: ApiJsonValue;
    }
  | {
      type: 'assistant.message.tool.result';
      toolCallId: string;
      result: ApiAssistantToolResult;
    }
  | { type: 'assistant.message.completed' }
  | { type: 'error'; code: string; message: string };

@Injectable({ providedIn: 'root' })
export class ChatClient {
  private readonly http: HttpClient = inject(HttpClient);
  private readonly config = inject(CHAT_CONFIG);

  loadChats(): Observable<ApiChat[]> {
    return this.http
      .get<ListResponse<ApiChat>>(`${this.config.apiBaseUrl}/chats`)
      .pipe(map((response) => response.items));
  }

  loadMessages(chatId: string): Observable<ApiMessage[]> {
    return this.http
      .get<ListResponse<ApiMessage>>(`${this.config.apiBaseUrl}/chats/${chatId}/messages`)
      .pipe(map((response) => response.items));
  }

  createChat(text: string): Observable<CreateChatStreamEvent> {
    return this.http
      .request('POST', `${this.config.apiBaseUrl}/chats`, {
        body: { content: text },
        observe: 'events',
        reportProgress: true,
        responseType: 'text',
      })
      .pipe(parseJsonLines<CreateChatStreamEvent>());
  }

  sendMessage(chatId: string, text: string): Observable<ChatStreamEvent> {
    return this.http
      .request('POST', `${this.config.apiBaseUrl}/chats/${chatId}/messages`, {
        body: { content: text },
        observe: 'events',
        reportProgress: true,
        responseType: 'text',
      })
      .pipe(parseJsonLines<ChatStreamEvent>());
  }
}
