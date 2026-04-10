import { Routes } from '@angular/router';
import { LayoutComponent } from './shared/components/layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'apply-leave',
        loadComponent: () => import('./features/apply-leave/apply-leave.component').then(m => m.ApplyLeaveComponent)
      },
      {
        path: 'approvals',
        loadComponent: () => import('./features/approvals/approvals.component').then(m => m.ApprovalsComponent)
      },
      {
        path: 'leave-types',
        loadComponent: () => import('./features/leave-types/leave-types.component').then(m => m.LeaveTypesComponent)
      },
      {
        path: 'leave-balance',
        loadComponent: () => import('./features/leave-balance/leave-balance.component').then(m => m.LeaveBalanceComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
