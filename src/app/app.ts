import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChatSidenav, ChatStore } from '@pheme-ai/chat';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { SessionAuthService } from '@pheme-ai/auth';

@Component({
  selector: 'app-root',
  imports: [ChatSidenav, RouterOutlet],
  template: `
    @if (authService.isAuthenticated()) {
      <ph-chat-sidenav
        [chats]="chats.value()"
        title="Pheme"
        brandLogoUrl="/branding/pheme-mark.svg"
      >
        <router-outlet />
      </ph-chat-sidenav>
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
  protected readonly authService = inject(SessionAuthService);
  private readonly chatStore = inject(ChatStore);

  protected readonly chats = rxResource({
    defaultValue: [],
    params: () => ({ isAuthenticated: this.authService.isAuthenticated() }),
    stream: ({ params }) => (params.isAuthenticated ? this.chatStore.loadChats() : of([])),
  });
}
