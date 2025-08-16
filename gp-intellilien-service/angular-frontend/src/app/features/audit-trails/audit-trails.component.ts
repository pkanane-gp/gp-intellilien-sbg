import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { AuditTrailsService, AuditLog } from '../../shared/services/audit-trails.service';
import { AuditDetailsDrawerComponent, AuditEvent } from '../../shared/components/audit-details-drawer/audit-details-drawer.component';
import { OrganizationService } from '../../shared/services/organization.service';
import { AuthService } from '../../shared/services/auth/auth.service';
import { Organization } from '../../shared/types/database.types';

@Component({
  selector: 'app-audit-trails',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, AuditDetailsDrawerComponent],
  templateUrl: './audit-trails.component.html',
  styleUrls: ['./audit-trails.component.css']
})
export class AuditTrailsComponent implements OnInit {
  auditLogs: AuditLog[] = [];
  filteredLogs: AuditLog[] = [];
  loading = false;
  error: string | null = null;
  
  // Filters
  searchTerm = '';
  selectedAction = '';
  selectedEventType = '';
  selectedEventCategory = '';
  selectedResourceType = '';
  selectedUser = '';
  selectedOutcome = '';
  selectedSeverity = '';
  selectedOrganization = '';
  dateFrom = '';
  dateTo = '';

  // Pagination
  currentPage = 1;
  pageSize = 50;
  totalPages = 0;
  totalRecords = 0;

  // Available filter options
  availableActions: string[] = [];
  availableEventTypes: string[] = [];
  availableEventCategories: string[] = [];
  availableResourceTypes: string[] = [];
  availableUsers: string[] = [];
  availableOutcomes: string[] = [];
  availableSeverities: string[] = [];
  availableOrganizations: Organization[] = [];
  
  // Master organization check
  isMasterOrg = false;
  showOrganizationFilter = false;

  // Audit Details Drawer
  isAuditDetailsOpen = false;
  selectedAuditEvent: AuditEvent | null = null;

  constructor(
    private auditTrailsService: AuditTrailsService,
    private organizationService: OrganizationService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.checkMasterOrgStatus();
    this.loadAuditLogs();
  }

  loadAuditLogs(): void {
    this.loading = true;
    this.error = null;

    const filters = {
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm || undefined,
      action: this.selectedAction || undefined,
      event_type: this.selectedEventType || undefined,
      event_category: this.selectedEventCategory || undefined,
      resource_type: this.selectedResourceType || undefined,
      user_id: this.selectedUser || undefined,
      outcome: this.selectedOutcome || undefined,
      severity: this.selectedSeverity || undefined,
      date_from: this.dateFrom || undefined,
      date_to: this.dateTo || undefined,
      organization_id: this.selectedOrganization || undefined
    };

    this.auditTrailsService.getAuditLogs(filters).subscribe({
      next: (response) => {
        this.auditLogs = response.events;
        this.filteredLogs = response.events;
        this.totalRecords = response.pagination.total;
        this.totalPages = response.pagination.pages;
        this.loading = false;

        // Update filter options
        this.updateFilterOptions();
      },
      error: (error) => {
        console.error('Audit logs error details:', error);
        
        if (error.status === 500) {
          this.error = 'Server error: The audit system is currently unavailable. Please contact your administrator or try again later.';
        } else if (error.status === 403) {
          this.error = 'Access denied: You do not have permission to view audit logs.';
        } else if (error.status === 404) {
          this.error = 'Audit service not found: The audit API endpoint may not be configured.';
        } else if (error.status === 0) {
          this.error = 'Network error: Unable to connect to the audit service. Please check your connection.';
        } else {
          this.error = `Failed to load audit logs: ${error.message || 'Unknown error occurred'}`;
        }
        
        this.loading = false;
      }
    });
  }

  updateFilterOptions(): void {
    // Extract unique values for filter dropdowns
    if (!this.auditLogs || !Array.isArray(this.auditLogs)) {
      return;
    }

    this.availableActions = [...new Set(this.auditLogs.map(log => log.action).filter(action => action))].sort() as string[];
    this.availableEventTypes = [...new Set(this.auditLogs.map(log => log.event_type).filter(type => type))].sort() as string[];
    this.availableEventCategories = [...new Set(this.auditLogs.map(log => log.event_category).filter(category => category))].sort() as string[];
    this.availableResourceTypes = [...new Set(this.auditLogs.map(log => log.resource_type).filter(type => type))].sort() as string[];
    this.availableUsers = [...new Set(this.auditLogs.map(log => log.user_name).filter(name => name))].sort() as string[];
    this.availableOutcomes = [...new Set(this.auditLogs.map(log => log.outcome).filter(outcome => outcome))].sort() as string[];
    this.availableSeverities = [...new Set(this.auditLogs.map(log => log.severity).filter(severity => severity))].sort() as string[];
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadAuditLogs();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedAction = '';
    this.selectedEventType = '';
    this.selectedEventCategory = '';
    this.selectedResourceType = '';
    this.selectedUser = '';
    this.selectedOutcome = '';
    this.selectedSeverity = '';
    this.selectedOrganization = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.currentPage = 1;
    this.loadAuditLogs();
  }

  refreshAuditLogs(): void {
    this.loadAuditLogs();
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadAuditLogs();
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

  formatTimestamp(timestamp: string): string {
    return new Date(timestamp).toLocaleString();
  }

  getOutcomeBadgeClass(outcome: string): string {
    switch (outcome.toLowerCase()) {
      case 'success':
        return 'badge-success';
      case 'failure':
        return 'badge-error';
      case 'partial':
        return 'badge-warning';
      default:
        return 'badge-default';
    }
  }

  getSeverityBadgeClass(severity: string): string {
    switch (severity.toLowerCase()) {
      case 'critical':
        return 'badge-error';
      case 'error':
        return 'badge-error';
      case 'warn':
        return 'badge-warning';
      case 'info':
        return 'badge-info';
      case 'debug':
        return 'badge-default';
      default:
        return 'badge-default';
    }
  }

  formatDetails(details: any): string {
    if (!details) return 'N/A';
    if (typeof details === 'string') return details;
    return JSON.stringify(details, null, 2);
  }

  getDisplayEndRecord(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalRecords);
  }

  trackByLog(_index: number, log: AuditLog): string {
    return log.event_id;
  }

  // Audit Details Drawer Methods
  openAuditDetails(log: AuditLog): void {
    // Convert AuditLog to AuditEvent format
    this.selectedAuditEvent = {
      id: log.id,
      event_id: log.event_id,
      event_timestamp: log.event_timestamp,
      event_type: log.event_type,
      event_category: log.event_category,
      user_id: log.user_id,
      user_name: log.user_name,
      user_email: log.user_email,
      user_role: log.user_role,
      organization_id: log.organization_id,
      organization_name: log.organization_name,
      resource_type: log.resource_type,
      resource_id: log.resource_id,
      action: log.action,
      outcome: log.outcome,
      severity: log.severity,
      ip_address: log.ip_address,
      user_agent: log.user_agent,
      session_id: log.session_id,
      request_id: log.request_id,
      details: log.details,
      metadata: log.metadata,
      old_data: log.old_data,
      new_data: log.new_data,
      created_at: log.created_at
    };
    this.isAuditDetailsOpen = true;
  }

  closeAuditDetails(): void {
    this.isAuditDetailsOpen = false;
    this.selectedAuditEvent = null;
  }

  getActionBadgeClass(action: string): string {
    const actionLower = action?.toLowerCase() || '';

    switch (actionLower) {
      case 'get':
      case 'read':
      case 'view':
        return 'badge-success'; // Green for read operations
      case 'post':
      case 'create':
      case 'add':
        return 'badge-info'; // Blue for create operations
      case 'put':
      case 'patch':
      case 'update':
      case 'edit':
        return 'badge-warning'; // Yellow/orange for update operations
      case 'delete':
      case 'remove':
        return 'badge-error'; // Red for delete operations
      case 'login':
      case 'logout':
      case 'authenticate':
        return 'badge-primary'; // Purple for auth operations
      default:
        return 'badge-neutral'; // Gray for other operations
    }
  }

  private checkMasterOrgStatus(): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      this.isMasterOrg = currentUser.is_master_org || false;
      this.showOrganizationFilter = this.isMasterOrg;
      
      if (this.showOrganizationFilter) {
        this.loadOrganizations();
      }
    }
  }

  private loadOrganizations(): void {
    this.organizationService.getOrganizations().subscribe({
      next: (organizations) => {
        this.availableOrganizations = organizations || [];
      },
      error: (error) => {
        console.error('Failed to load organizations:', error);
      }
    });
  }
}
