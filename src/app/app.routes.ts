import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login').then(m => m.Login)
  },
  {path: 'dashboard', loadComponent: () => import('./features/auth/dashboard/dashboard').then(m => m.DashboardComponent) },
  {path: 'ruta', loadComponent: () => import('./features/auth/ruta/ruta').then(m => m.Ruta) },
  {path: 'usuario', loadComponent: () => import('./features/auth/usuario/usuario').then(m => m.Usuario) },
  {path: 'historial-trayecto', loadComponent: () => import('./features/auth/historial-trayecto/historial-trayecto').then(m => m.HistorialTrayecto) },




  { path: '**', redirectTo: 'login' }
];
