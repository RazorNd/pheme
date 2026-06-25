import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChatSidenav } from './components/chat-sidenav/chat-sidenav';
import { ChatStore } from './services/chat-store';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { AuthService } from './services/auth-service';

@Component({
  selector: 'app-root',
  imports: [ChatSidenav, RouterOutlet],
  template: `
    @if (authService.isAuthenticated()) {
      <app-chat-sidenav [chats]="chats.value()">
        <router-outlet />
      </app-chat-sidenav>
    } @else {
      <router-outlet />
    }
  `,
  styles: `
    :host {
      display: block;
      height: 100dvh;
    }
  `,
})
export class App {
  protected readonly authService = inject(AuthService);
  private readonly chatStore = inject(ChatStore);

  protected readonly chats = rxResource({
    defaultValue: [],
    params: () => ({ isAuthenticated: this.authService.isAuthenticated() }),
    stream: ({ params }) => (params.isAuthenticated ? this.chatStore.loadChats() : of([])),
  });
}
