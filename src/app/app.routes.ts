import { Routes } from '@angular/router';
import { sessionAuthGuard } from '@pheme-ai/auth';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('@pheme-ai/auth/pages/login').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [sessionAuthGuard],
    loadComponent: () => import('@pheme-ai/chat/pages/home').then((m) => m.HomePage),
  },
  {
    path: 'chats/:chatId',
    canActivate: [sessionAuthGuard],
    loadComponent: () => import('@pheme-ai/chat/pages/chat').then((m) => m.ChatPage),
  },
  {
    path: '404',
    loadComponent: () =>
      import('./pages/not-found-page/not-found-page').then((m) => m.NotFoundPage),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/not-found-page/not-found-page').then((m) => m.NotFoundPage),
  },
];
