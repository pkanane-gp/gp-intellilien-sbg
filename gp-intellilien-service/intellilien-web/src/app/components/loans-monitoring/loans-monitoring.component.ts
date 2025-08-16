import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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

  constructor(private loanService: LoanMonitoringService) {}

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

  getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'received': return 'chip-primary';
      case 'processing': return 'chip-warning';
      case 'approved': return 'chip-success';
      case 'rejected': return 'chip-error';
      default: return 'chip';
    }
  }

  // Event handlers for dropdown actions
  viewLoanDetails(loan: LoanMonitoringRecord): void {
    this.selectedLoan = loan;
    this.triggerPopup('#view-loan-popup');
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