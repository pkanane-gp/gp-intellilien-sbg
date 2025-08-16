import { Route } from '@angular/router';
import { AuthGuard } from './shared/guards/auth.guard';
import { LoginGuard } from './shared/guards/login.guard';

export const appRoutes: Route[] = [
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent),
    canActivate: [LoginGuard]
  },
  {
    path: 'mfa-verify',
    loadComponent: () => import('./features/auth/mfa-verify/mfa-verify.component').then(m => m.MfaVerifyComponent),
  },
  {
    path: 'mfa-setup',
    loadComponent: () => import('./features/auth/mfa-setup/mfa-setup.component').then(m => m.MfaSetupComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'mfa-test',
    loadComponent: () => import('./features/auth/mfa-test/mfa-test.component').then(m => m.MfaTestComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'auth/setup',
    loadComponent: () => import('./features/auth/user-setup/user-setup.component').then(m => m.UserSetupComponent)
  },
  {
    path: 'users',
    loadComponent: () => import('./features/user-management/user-management.component').then(m => m.UserManagementComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'invite-user',
    loadComponent: () => import('./features/invite-user/invite-user.component').then(m => m.InviteUserComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'test-system',
    loadComponent: () => import('./features/test-system/test-system.component').then(m => m.TestSystemComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'organizations',
    loadComponent: () => import('./features/organization-management/organization-management.component').then(m => m.OrganizationManagementComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'onboard-brokerage',
    loadComponent: () =>
      import('./features/brokerage-onboarding').then(m => m.BrokerageOnboardingComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'settings',
    loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'audit-trails',
    loadComponent: () => import('./features/audit-trails/audit-trails.component').then(m => m.AuditTrailsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'email-notifications',
    loadComponent: () => import('./features/email-notifications/email-notifications.component').then(m => m.EmailNotificationsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'error',
    loadComponent: () => import('./features/error/error-page.component').then(m => m.ErrorPageComponent)
  },
  {
    path: '**',
    redirectTo: '/login'
  }
];
