import { Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Router } from '@angular/router';
import { CHAT_CONFIG } from '../../chat-config';
import { ChatComposer } from '../../components/chat-composer/chat-composer';
import { ChatStore } from '../../services/chat-store';

@Component({
  selector: 'ph-home-page',
  imports: [ChatComposer, MatCardModule],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  private readonly chatConfig = inject(CHAT_CONFIG);
  private readonly chatStore = inject(ChatStore);
  private readonly router = inject(Router);

  protected createChat(text: string): void {
    this.chatStore.createChat(text).subscribe((chatId) => {
      void this.router.navigate([...this.chatConfig.chatPath, chatId]);
    });
  }
}
