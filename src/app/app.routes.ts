import { Routes } from '@angular/router';
import { sessionAuthGuard } from '@pheme/auth';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('@pheme/auth/pages/login').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [sessionAuthGuard],
    loadComponent: () => import('@pheme/chat/pages/home').then((m) => m.HomePage),
  },
  {
    path: 'chats/:chatId',
    canActivate: [sessionAuthGuard],
    loadComponent: () => import('@pheme/chat/pages/chat').then((m) => m.ChatPage),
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
