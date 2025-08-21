import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { EmailNotificationsService, EmailNotification } from '../../services/email-notifications/email-notifications.service';

@Component({
  selector: 'app-email-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './email-notifications.component.html',
  styleUrls: ['./email-notifications.component.css']
})
export class EmailNotificationsComponent implements OnInit {
  emailNotifications: EmailNotification[] = [];
  filteredNotifications: EmailNotification[] = [];
  loading = false;
  error: string | null = null;
  
  // Filters
  searchTerm = '';
  selectedStatus = '';
  selectedRecipientGroup = '';
  dateFrom = '';
  dateTo = '';

  // Pagination
  currentPage = 1;
  pageSize = 50;
  totalPages = 0;
  totalRecords = 0;

  // Available filter options
  availableStatuses: string[] = [];
  availableRecipientGroups: string[] = [];

  constructor(private emailNotificationsService: EmailNotificationsService) {}

  ngOnInit(): void {
    this.loadEmailNotifications();
  }

  loadEmailNotifications(): void {
    this.loading = true;
    this.error = null;

    const filters = {
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm || undefined,
      status: this.selectedStatus || undefined,
      recipient_group: this.selectedRecipientGroup || undefined,
      date_from: this.dateFrom || undefined,
      date_to: this.dateTo || undefined
    };

    this.emailNotificationsService.getEmailNotifications(filters).subscribe({
      next: (response) => {
        this.emailNotifications = response.notifications;
        this.filteredNotifications = response.notifications;
        this.totalRecords = response.pagination.total;
        this.totalPages = response.pagination.pages;
        this.loading = false;

        this.updateFilterOptions();
      },
      error: (error) => {
        console.error('Email notifications error details:', error);
        
        if (error.status === 500) {
          this.error = 'Server error: The email notification system is currently unavailable. Please contact your administrator or try again later.';
        } else if (error.status === 403) {
          this.error = 'Access denied: You do not have permission to view email notifications.';
        } else if (error.status === 404) {
          this.error = 'Email notification service not found: The API endpoint may not be configured.';
        } else if (error.status === 0) {
          this.error = 'Network error: Unable to connect to the email notification service. Please check your connection.';
        } else {
          this.error = `Failed to load email notifications: ${error.message || 'Unknown error occurred'}`;
        }
        
        this.loading = false;
      }
    });
  }

  updateFilterOptions(): void {
    if (!this.emailNotifications || !Array.isArray(this.emailNotifications)) {
      return;
    }

    this.availableStatuses = [...new Set(this.emailNotifications.map(notification => notification.status).filter(status => status))].sort() as string[];
    this.availableRecipientGroups = [...new Set(this.emailNotifications.map(notification => notification.recipientGroup).filter(group => group))].sort() as string[];
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadEmailNotifications();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedRecipientGroup = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 1;
    this.loadEmailNotifications();
  }

  refreshNotifications(): void {
    this.loadEmailNotifications();
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadEmailNotifications();
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  formatTimestamp(timestamp: string | null): string {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleString();
  }

  getStatusBadgeClass(status: string): string {
    switch (status.toUpperCase()) {
      case 'SENT':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'PROCESSING':
        return 'bg-blue-100 text-blue-800';
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getDisplayEndRecord(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalRecords);
  }

  trackByNotification(_index: number, notification: EmailNotification): number {
    return notification.id;
  }

  getRecipientEmails(recipientEmails: string | null): string[] {
    if (!recipientEmails) return [];
    try {
      return JSON.parse(recipientEmails);
    } catch {
      return [];
    }
  }

  formatRecipients(recipientEmails: string | null): string {
    const emails = this.getRecipientEmails(recipientEmails);
    if (emails.length === 0) return 'N/A';
    if (emails.length === 1) return emails[0];
    return `${emails[0]} (+${emails.length - 1} more)`;
  }

  retryFailedEmail(notification: EmailNotification): void {
    if (notification.status !== 'FAILED') return;
    
    this.emailNotificationsService.retryEmailNotification(notification.id).subscribe({
      next: () => {
        this.loadEmailNotifications();
      },
      error: (error) => {
        console.error('Failed to retry email:', error);
        this.error = 'Failed to retry email notification';
      }
    });
  }

  canRetry(notification: EmailNotification): boolean {
    return notification.status === 'FAILED' && notification.retryCount < notification.maxRetries;
  }

  getRelatedEntityDisplay(notification: EmailNotification): string {
    if (!notification.relatedEntityType || !notification.relatedEntityId) {
      return 'N/A';
    }
    return `${notification.relatedEntityType} #${notification.relatedEntityId}`;
  }
}