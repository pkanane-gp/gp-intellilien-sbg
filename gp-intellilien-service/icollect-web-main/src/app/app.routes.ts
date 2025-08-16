import { Routes } from '@angular/router';
import { ReportsComponent } from './components/pages/reports/reports.component';
import { TransactionsTillComponent } from './components/pages/transactions-till/transactions-till.component';
import { MerchantsManagementComponent } from './components/pages/merchants-management/merchants-management.component';
import { ApprovalsManagementComponent } from './components/pages/approvals-management/approvals-management.component';
import { isAuthenticated } from './services/shared/guards/auth-guard';
import { AuthComponent } from './components/layouts/auth/auth.component';
import { PublicComponent } from './components/layouts/public/public.component';
import { OfflineProcessingComponent } from './components/pages/offline-processing/offline-processing.component';
import { UserManagementComponent } from './components/pages/user-management/user-management.component';

export const routes: Routes = [
    {
        path: '',
        component: AuthComponent,
        children: [
            { 
                path: '',
                redirectTo: '/reports',
                pathMatch: 'full'
            },
            {
                path: "reports",
                component: ReportsComponent
            },
            {
                path: "transactions-till",
                component: TransactionsTillComponent
            },
            {
                path: "merchants-management",
                component: MerchantsManagementComponent
            },
            {
                path: "approvals-management",
                component: ApprovalsManagementComponent
            },
            {
                path: "offline-processing",
                component: OfflineProcessingComponent
            },
            {
                path: "user-management",
                component: UserManagementComponent
            }
        ],
        canActivate: [isAuthenticated]
    },
    { 
        path: 'receipt',
        component: PublicComponent,
        children: [
            {
                path: ":merchantNamespace/:receiptNumber",
                loadComponent: () => import('./components/pages/receipt/receipt.component').then(m => m.ReceiptComponent),
            }
        ]
    }
];
