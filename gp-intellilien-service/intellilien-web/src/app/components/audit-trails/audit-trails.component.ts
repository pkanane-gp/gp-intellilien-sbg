import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { AuditTrailsService, AuditEvent } from '../../services/audit-trails/audit-trails.service';

@Component({
  selector: 'app-audit-trails',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './audit-trails.component.html',
  styleUrls: ['./audit-trails.component.css']
})
export class AuditTrailsComponent implements OnInit {
  auditEvents: AuditEvent[] = [];
  filteredEvents: AuditEvent[] = [];
  loading = false;
  error: string | null = null;
  
  // Filters
  searchTerm = '';
  selectedEventType = '';
  selectedStatus = '';
  dateFrom = '';
  dateTo = '';

  // Pagination
  currentPage = 1;
  pageSize = 50;
  totalPages = 0;
  totalRecords = 0;

  // Available filter options
  availableEventTypes: string[] = [];
  availableStatuses: string[] = [];

  constructor(private auditTrailsService: AuditTrailsService) {}

  ngOnInit(): void {
    this.loadAuditEvents();
  }

  loadAuditEvents(): void {
    this.loading = true;
    this.error = null;

    const filters = {
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm || undefined,
      event_type: this.selectedEventType || undefined,
      status: this.selectedStatus || undefined,
      date_from: this.dateFrom || undefined,
      date_to: this.dateTo || undefined
    };

    this.auditTrailsService.getAuditEvents(filters).subscribe({
      next: (response) => {
        this.auditEvents = response.events;
        this.filteredEvents = response.events;
        this.totalRecords = response.pagination.total;
        this.totalPages = response.pagination.pages;
        this.loading = false;

        this.updateFilterOptions();
      },
      error: (error) => {
        console.error('Audit trails error details:', error);
        
        if (error.status === 500) {
          this.error = 'Server error: The audit trails system is currently unavailable. Please contact your administrator or try again later.';
        } else if (error.status === 403) {
          this.error = 'Access denied: You do not have permission to view audit trails.';
        } else if (error.status === 404) {
          this.error = 'Audit trails service not found: The API endpoint may not be configured.';
        } else if (error.status === 0) {
          this.error = 'Network error: Unable to connect to the audit trails service. Please check your connection.';
        } else {
          this.error = `Failed to load audit trails: ${error.message || 'Unknown error occurred'}`;
        }
        
        this.loading = false;
      }
    });
  }

  updateFilterOptions(): void {
    if (!this.auditEvents || !Array.isArray(this.auditEvents)) {
      return;
    }

    this.availableEventTypes = [...new Set(this.auditEvents.map(event => event.eventType).filter(type => type))].sort() as string[];
    this.availableStatuses = [...new Set(this.auditEvents.map(event => event.status).filter(status => status))].sort() as string[];
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadAuditEvents();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedEventType = '';
    this.selectedStatus = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 1;
    this.loadAuditEvents();
  }

  refreshEvents(): void {
    this.loadAuditEvents();
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadAuditEvents();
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

  getEventTypeBadgeClass(eventType: string): string {
    switch (eventType.toLowerCase()) {
      case 'process_started':
        return 'bg-blue-100 text-blue-800';
      case 'process_completed':
        return 'bg-green-100 text-green-800';
      case 'monitoring_record_created':
        return 'bg-purple-100 text-purple-800';
      case 'email_notification_sent':
        return 'bg-green-100 text-green-800';
      case 'email_notification_failed':
        return 'bg-red-100 text-red-800';
      case 'webhook_received':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status.toUpperCase()) {
      case 'SUCCESS':
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
      case 'ERROR':
        return 'bg-red-100 text-red-800';
      case 'PENDING':
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getDisplayEndRecord(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalRecords);
  }

  trackByEvent(_index: number, event: AuditEvent): number {
    return event.id;
  }

  formatDetails(details: any): string {
    if (!details) return 'N/A';
    if (typeof details === 'string') return details;
    return JSON.stringify(details, null, 2);
  }
}