import { Component, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-chat-composer',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  template: `
    <form class="composer" (submit)="sendMessage(); $event.preventDefault()">
      <mat-form-field appearance="outline">
        <mat-label>Message</mat-label>
        <textarea matInput rows="1" [formControl]="draft" aria-label="Enter message"></textarea>
        <button
          mat-icon-button
          matSuffix
          type="submit"
          [disabled]="!draft.value.trim()"
          aria-label="Send message"
        >
          <mat-icon>send</mat-icon>
        </button>
      </mat-form-field>
    </form>
  `,
  styleUrl: './chat-composer.scss',
})
export class ChatComposer {
  readonly messageSent = output<string>();
  protected readonly draft = new FormControl('', { nonNullable: true });

  protected sendMessage(): void {
    const text = this.draft.value.trim();

    if (!text) {
      return;
    }

    this.messageSent.emit(text);
    this.draft.reset();
  }
}
