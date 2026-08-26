import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in · Assembly Lines',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'assembly-lines' },
      {
        path: 'products',
        title: 'Products · Assembly Lines',
        loadComponent: () =>
          import('./features/products/products-page').then((m) => m.ProductsPage),
      },
      {
        path: 'assembly-lines',
        title: 'Assembly lines · Assembly Lines',
        loadComponent: () =>
          import('./features/assembly-lines/assembly-lines-page').then((m) => m.AssemblyLinesPage),
      },
      {
        path: 'assembly-lines/:id/workstations',
        title: 'Allocations · Assembly Lines',
        loadComponent: () =>
          import('./features/allocations/allocation-page').then((m) => m.AllocationPage),
      },
      {
        path: 'workstations',
        title: 'Workstations · Assembly Lines',
        loadComponent: () =>
          import('./features/workstations/workstations-page').then((m) => m.WorkstationsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
