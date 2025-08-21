import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LoanMonitoringService } from '../../services/api/loan-monitoring.service';
import { LoanMonitoringRecord } from '../../models/loan-monitoring.model';

@Component({
  selector: 'app-loans-monitoring',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './loans-monitoring.component.html',
  styleUrls: ['./loans-monitoring.component.css'],
})
export class LoansMonitoringComponent implements OnInit {
  loans: LoanMonitoringRecord[] = [];
  filteredLoans: LoanMonitoringRecord[] = [];
  loading = true;
  error: string | null = null;
  searchTerm = '';
  statusFilter = 'ALL';
  selectedLoan: LoanMonitoringRecord | null = null;
  newStatus = '';
  newNotes = '';
  isFiltered = false;

  constructor(private loanService: LoanMonitoringService, private router: Router) {}

  ngOnInit(): void {
    this.loadLoans();
  }

  loadLoans(): void {
    this.loanService.getLoans().subscribe({
      next: (data) => {
        this.loans = data;
        this.filteredLoans = data;
        this.loading = false;
        console.log('Loans loaded:', data.length, 'loans');
      },
      error: (err) => {
        this.error = 'Failed to load loan records';
        this.loading = false;
        console.error('Error loading loans:', err);
      }
    });
  }

  onSearchChange(): void {
    this.filterLoans();
  }

  onStatusFilterChange(): void {
    this.filterLoans();
  }

  applyFilters(): void {
    this.isFiltered = this.statusFilter !== 'ALL';
    this.filterLoans();
  }
  
  clearFilters(): void {
    this.statusFilter = 'ALL';
    this.searchTerm = '';
    this.isFiltered = false;
    this.filterLoans();
  }
  
  private filterLoans(): void {
    this.filteredLoans = this.loans.filter(loan => {
      const matchesSearch = this.searchTerm === '' || 
        loan.sourceLoanId.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        loan.sourceAccountId.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      const matchesStatus = this.statusFilter === 'ALL' || 
        loan.workflowStatus === this.statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(date: Date): string {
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

  trackByLoan(index: number, loan: LoanMonitoringRecord): any {
    return loan.id;
  }

  // Event handlers for dropdown actions
  viewLoanDetails(loan: LoanMonitoringRecord): void {
    this.router.navigate(['/loans-monitoring', loan.id]);
  }
  
  openUpdateModal(loan: LoanMonitoringRecord): void {
    this.selectedLoan = loan;
    this.newStatus = loan.workflowStatus;
    this.newNotes = loan.processingNotes || '';
    this.triggerPopup('#update-status-popup');
  }
  
  private triggerPopup(selector: string): void {
    const popup = document.querySelector(selector) as any;
    if (popup) {
      popup.style.display = 'flex';
      popup.setAttribute('data-popup-open', 'true');
    }
  }

  updateStatus(): void {
    if (!this.selectedLoan) return;

    this.loanService.updateLoanStatus(this.selectedLoan.id, this.newStatus, this.newNotes)
      .subscribe({
        next: (success) => {
          if (success) {
            this.selectedLoan!.workflowStatus = this.newStatus;
            this.selectedLoan!.processingNotes = this.newNotes;
            this.selectedLoan!.workflowLastUpdate = new Date();
            this.closePopup('#update-status-popup');
          }
        },
        error: (err) => {
          console.error('Error updating status:', err);
        }
      });
  }
  
  private closePopup(selector: string): void {
    const popup = document.querySelector(selector) as any;
    if (popup) {
      popup.style.display = 'none';
      popup.removeAttribute('data-popup-open');
    }
    this.selectedLoan = null;
    this.newStatus = '';
    this.newNotes = '';
  }

  getUniqueStatuses(): string[] {
    const statuses = [...new Set(this.loans.map(loan => loan.workflowStatus))];
    return statuses;
  }
}