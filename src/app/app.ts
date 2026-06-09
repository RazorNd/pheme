import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChatSidenav } from './components/chat-sidenav/chat-sidenav';
import { ChatStore } from './services/chat-store';

@Component({
  selector: 'app-root',
  imports: [ChatSidenav, RouterOutlet],
  template: `
    <app-chat-sidenav [chats]="chats()">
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

  protected readonly chats = this.chatStore.chatSummaries;
}
