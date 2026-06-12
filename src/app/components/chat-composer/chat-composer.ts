import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, inject, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-chat-composer',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
    TextFieldModule,
  ],
  template: `
    <form class="composer" (submit)="sendMessage(); $event.preventDefault()">
      <mat-form-field appearance="outline">
        <mat-label>Message</mat-label>
        <textarea
          matInput
          cdkTextareaAutosize
          cdkAutosizeMinRows="1"
          cdkAutosizeMaxRows="6"
          rows="1"
          [formControl]="draft"
          aria-label="Enter message"
          (keydown.enter)="handleEnter($event)"
        ></textarea>
        @if (!isMobile()) {
          <mat-hint>Enter to send, Shift+Enter for a new line.</mat-hint>
        }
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

  private readonly breakpointObserver = inject(BreakpointObserver);

  protected readonly isMobile = toSignal(
    this.breakpointObserver
      .observe(['(hover: hover) and (pointer: fine)'])
      .pipe(map((r) => !r.matches)),
  );

  protected sendMessage(): void {
    const text = this.draft.value.trim();

    if (!text) {
      return;
    }

    this.messageSent.emit(text);
    this.draft.reset();
  }

  protected handleEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;

    if (keyboardEvent.shiftKey || this.isMobile()) {
      return;
    }

    keyboardEvent.preventDefault();
    this.sendMessage();
  }
}
