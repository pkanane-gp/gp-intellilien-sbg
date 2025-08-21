import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LoanMonitoringService } from '../../services/api/loan-monitoring.service';
import { LoanMonitoringRecord } from '../../models/loan-monitoring.model';

@Component({
  selector: 'app-loan-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './loan-detail.component.html',
  styleUrls: ['./loan-detail.component.css']
})
export class LoanDetailComponent implements OnInit {
  loan: LoanMonitoringRecord | null = null;
  loading = true;
  error: string | null = null;
  loanId: number | null = null;

  // Account monitoring related properties
  accounts: AccountMonitoring[] = [];
  showAccountForm = false;
  newAccount = {
    accountNumber: '',
    accountType: 'BANK_ACCOUNT',
    description: ''
  };
  accountsLoading = false;
  accountError: string | null = null;

  // Status update properties
  showStatusForm = false;
  newStatus = '';
  newNotes = '';
  statusOptions = ['RECEIVED', 'PROCESSING', 'APPROVED', 'REJECTED', 'MONITORING'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private loanService: LoanMonitoringService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.loanId = +params['id'];
      if (this.loanId) {
        this.loadLoanDetails();
        this.loadAccounts();
      }
    });
  }

  loadLoanDetails(): void {
    if (!this.loanId) return;
    
    this.loading = true;
    this.error = null;

    this.loanService.getLoanById(this.loanId).subscribe({
      next: (loan) => {
        this.loan = loan;
        this.newStatus = loan.workflowStatus;
        this.newNotes = loan.processingNotes || '';
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load loan details';
        this.loading = false;
        console.error('Error loading loan:', err);
      }
    });
  }

  loadAccounts(): void {
    if (!this.loanId) return;

    this.accountsLoading = true;
    this.accountError = null;

    // Call the account monitoring API
    fetch(`http://localhost:8080/account-monitoring/monitoring-record/${this.loanId}`)
      .then(response => response.json())
      .then(accounts => {
        this.accounts = accounts;
        this.accountsLoading = false;
      })
      .catch(err => {
        this.accountError = 'Failed to load monitoring accounts';
        this.accountsLoading = false;
        console.error('Error loading accounts:', err);
      });
  }

  addAccount(): void {
    if (!this.loanId || !this.newAccount.accountNumber.trim()) return;

    const accountData = {
      accountNumber: this.newAccount.accountNumber.trim(),
      accountType: this.newAccount.accountType,
      description: this.newAccount.description.trim() || null,
      createdBy: 'user'
    };

    fetch(`http://localhost:8080/account-monitoring/monitoring-record/${this.loanId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(accountData)
    })
    .then(response => {
      if (!response.ok) {
        return response.json().then(err => Promise.reject(err));
      }
      return response.json();
    })
    .then(result => {
      this.loadAccounts();
      this.resetAccountForm();
      this.showAccountForm = false;
      // Refresh loan details to update status
      this.loadLoanDetails();
    })
    .catch(err => {
      this.accountError = err.error || 'Failed to add account';
      console.error('Error adding account:', err);
    });
  }

  removeAccount(accountId: number): void {
    if (!confirm('Are you sure you want to remove this account from monitoring?')) return;

    fetch(`http://localhost:8080/account-monitoring/${accountId}`, {
      method: 'DELETE'
    })
    .then(response => {
      if (!response.ok) {
        return response.json().then(err => Promise.reject(err));
      }
      return response.json();
    })
    .then(result => {
      this.loadAccounts();
      // Refresh loan details to update status
      this.loadLoanDetails();
    })
    .catch(err => {
      this.accountError = err.error || 'Failed to remove account';
      console.error('Error removing account:', err);
    });
  }

  updateStatus(): void {
    if (!this.loan) return;

    this.loanService.updateLoanStatus(this.loan.id, this.newStatus, this.newNotes)
      .subscribe({
        next: (success) => {
          if (success) {
            this.loan!.workflowStatus = this.newStatus;
            this.loan!.processingNotes = this.newNotes;
            this.loan!.workflowLastUpdate = new Date();
            this.showStatusForm = false;
          }
        },
        error: (err) => {
          console.error('Error updating status:', err);
        }
      });
  }

  resetAccountForm(): void {
    this.newAccount = {
      accountNumber: '',
      accountType: 'BANK_ACCOUNT',
      description: ''
    };
    this.accountError = null;
  }

  goBack(): void {
    this.router.navigate(['/loans-monitoring']);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(date: Date | string): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(date));
  }

  getStatusBadgeClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'received': return 'bg-blue-100 text-blue-800';
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'monitoring': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
}

interface AccountMonitoring {
  id: number;
  accountNumber: string;
  accountType: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}