import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatDrawerMode, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { map } from 'rxjs';
import { ChatSummary } from '../../models/chat';

@Component({
  selector: 'app-chat-sidenav',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './chat-sidenav.html',
  styleUrl: './chat-sidenav.scss',
})
export class ChatSidenav {
  private readonly breakpointObserver = inject(BreakpointObserver);

  readonly chats = input.required<ChatSummary[]>();

  protected readonly isMobile = toSignal(
    this.breakpointObserver.observe(Breakpoints.HandsetPortrait).pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly desktopSidenavOpened = signal(true);
  protected readonly mobileSidenavOpened = signal(false);
  protected readonly sidenavMode = computed<MatDrawerMode>(() => (this.isMobile() ? 'over' : 'side'));
  protected readonly sidenavOpened = computed(() =>
    this.isMobile() ? this.mobileSidenavOpened() : this.desktopSidenavOpened(),
  );

  protected toggleSidenav(): void {
    if (this.isMobile()) {
      this.mobileSidenavOpened.update((opened) => !opened);
      return;
    }

    this.desktopSidenavOpened.update((opened) => !opened);
  }

  protected setSidenavOpened(opened: boolean): void {
    if (this.isMobile()) {
      this.mobileSidenavOpened.set(opened);
      return;
    }

    this.desktopSidenavOpened.set(opened);
  }

  protected closeMobileSidenav(): void {
    if (this.isMobile()) {
      this.mobileSidenavOpened.set(false);
    }
  }
}
