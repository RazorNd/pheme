import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { ChatStore } from '../../services/chat-store';

@Component({
  selector: 'app-home-page',
  imports: [MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  private readonly chatStore = inject(ChatStore);
  private readonly router = inject(Router);

  protected createChat(): void {
    const chatId = this.chatStore.createChat();

    void this.router.navigate(['/chats', chatId]);
  }
}
