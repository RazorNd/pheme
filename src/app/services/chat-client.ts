import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { parseJsonLines } from '../operators/parse-json-lines';

export type ApiMessageRole = 'assistant' | 'user';

export interface ApiChat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview?: string;
}

export interface ApiMessage {
  id: string;
  chatId: string;
  role: ApiMessageRole;
  content: string;
  createdAt: string;
}

interface ListResponse<T> {
  items: T[];
}

export type CreateChatStreamEvent =
  | { type: 'chat.created'; chatId: string; title: string }
  | ChatStreamEvent;

export type ChatStreamEvent =
  | { type: 'user.message.saved'; messageId: string }
  | { type: 'assistant.message.started'; messageId: string }
  | { type: 'assistant.message.delta'; content: string }
  | { type: 'assistant.message.completed' }
  | { type: 'error'; code: string; message: string };

@Injectable({ providedIn: 'root' })
export class ChatClient {
  private readonly http: HttpClient = inject(HttpClient);

  loadChats(): Observable<ApiChat[]> {
    return this.http
      .get<ListResponse<ApiChat>>('/api/chats')
      .pipe(map((response) => response.items));
  }

  loadMessages(chatId: string): Observable<ApiMessage[]> {
    return this.http
      .get<ListResponse<ApiMessage>>(`/api/chats/${chatId}/messages`)
      .pipe(map((response) => response.items));
  }

  createChat(text: string): Observable<CreateChatStreamEvent> {
    return this.http
      .request('POST', '/api/chats', {
        body: { content: text },
        observe: 'events',
        reportDownloadProgress: true,
        responseType: 'text',
      })
      .pipe(parseJsonLines<CreateChatStreamEvent>());
  }

  sentMessage(chatId: string, text: string): Observable<ChatStreamEvent> {
    return this.http
      .request('POST', `/api/chats/${chatId}/messages`, {
        body: { content: text },
        observe: 'events',
        reportDownloadProgress: true,
        responseType: 'text',
      })
      .pipe(parseJsonLines<ChatStreamEvent>());
  }
}
