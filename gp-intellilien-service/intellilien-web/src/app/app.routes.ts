import { Routes } from '@angular/router';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { LoansMonitoringComponent } from './components/loans-monitoring/loans-monitoring.component';
import { EmailNotificationsComponent } from './components/email-notifications/email-notifications.component';
import { AuditTrailsComponent } from './components/audit-trails/audit-trails.component';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'loans-monitoring', component: LoansMonitoringComponent },
  { path: 'loans-monitoring/:id', loadComponent: () => import('./components/loan-detail/loan-detail.component').then(m => m.LoanDetailComponent) },
  { path: 'email-notifications', component: EmailNotificationsComponent },
  { path: 'audit-trails', component: AuditTrailsComponent },
  { path: '**', redirectTo: '/dashboard' }
];
