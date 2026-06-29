import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, inject, input, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatDrawerMode, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { map } from 'rxjs';
import { CHAT_CONFIG } from '../../chat-config';
import { ChatSummary } from '../../models/chat';

@Component({
  selector: 'ph-chat-sidenav',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    NgOptimizedImage,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './chat-sidenav.html',
  styleUrl: './chat-sidenav.scss',
})
export class ChatSidenav {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly chatConfig = inject(CHAT_CONFIG);

  readonly chats = input.required<ChatSummary[]>();
  readonly title = input('Simple Chat');
  readonly brandLogoUrl = input('');
  readonly chatPath = input<readonly string[]>(this.chatConfig.chatPath);
  readonly newChatPath = input<readonly string[]>(this.chatConfig.newChatPath);

  protected readonly isCompactLayout = toSignal(
    this.breakpointObserver
      .observe([Breakpoints.Handset, Breakpoints.TabletPortrait])
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly desktopSidenavOpened = signal(true);
  protected readonly compactSidenavOpened = signal(false);
  protected readonly sidenavMode = computed<MatDrawerMode>(() =>
    this.isCompactLayout() ? 'over' : 'side',
  );
  protected readonly sidenavOpened = computed(() =>
    this.isCompactLayout() ? this.compactSidenavOpened() : this.desktopSidenavOpened(),
  );

  protected chatRoute(chatId: string): readonly string[] {
    return [...this.chatPath(), chatId];
  }

  protected toggleSidenav(): void {
    if (this.isCompactLayout()) {
      this.compactSidenavOpened.update((opened) => !opened);
      return;
    }

    this.desktopSidenavOpened.update((opened) => !opened);
  }

  protected setSidenavOpened(opened: boolean): void {
    if (this.isCompactLayout()) {
      this.compactSidenavOpened.set(opened);
      return;
    }

    this.desktopSidenavOpened.set(opened);
  }

  protected closeCompactSidenav(): void {
    if (this.isCompactLayout()) {
      this.compactSidenavOpened.set(false);
    }
  }
}
