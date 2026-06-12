import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChatSidenav } from './components/chat-sidenav/chat-sidenav';
import { ChatStore } from './services/chat-store';
import { rxResource } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-root',
  imports: [ChatSidenav, RouterOutlet],
  template: `
    <app-chat-sidenav [chats]="chats.value()">
      <router-outlet />
    </app-chat-sidenav>
  `,
  styles: `
    :host {
      display: block;
      height: 100dvh;
    }
  `,
})
export class App {
  private readonly chatStore = inject(ChatStore);

  protected readonly chats = rxResource({
    defaultValue: [],
    stream: () => this.chatStore.loadChats(),
  });
}
