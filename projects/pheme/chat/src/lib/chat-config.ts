import { makeEnvironmentProviders, InjectionToken, type EnvironmentProviders } from '@angular/core';

export interface ChatConfig {
  apiBaseUrl: string;
  chatPath: readonly string[];
  newChatPath: readonly string[];
}

const defaultChatConfig: ChatConfig = {
  apiBaseUrl: '/api',
  chatPath: ['/chats'],
  newChatPath: ['/'],
};

export const CHAT_CONFIG = new InjectionToken<ChatConfig>('CHAT_CONFIG', {
  providedIn: 'root',
  factory: () => defaultChatConfig,
});

export function provideChat(config: Partial<ChatConfig> = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: CHAT_CONFIG,
      useValue: { ...defaultChatConfig, ...config },
    },
  ]);
}
