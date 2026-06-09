import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Message } from '../../models/chat';

@Component({
  selector: 'app-message-list',
  imports: [MatCardModule],
  template: `
    <main class="messages" aria-label="Current chat">
      @for (message of messages(); track $index) {
        <mat-card [class.user-message]="message.author === 'user'"
                  [appearance]="message.author === 'user' ? 'filled' : 'outlined'">
          <mat-card-content>{{ message.text }}</mat-card-content>
        </mat-card>
      }
    </main>
  `,
  styleUrl: './message-list.scss',
})
export class MessageList {
  readonly messages = input.required<Message[]>();
}
