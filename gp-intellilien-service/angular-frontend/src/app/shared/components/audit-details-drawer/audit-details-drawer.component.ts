import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface AuditEvent {
  id: number;
  event_id: string;
  event_timestamp: string;
  event_type?: string;
  event_category?: string;
  user_id?: string;
  user_name?: string;
  user_email?: string;
  user_role?: string;
  organization_id?: string;
  organization_name?: string;
  resource_type?: string;
  resource_id?: string;
  action?: string;
  outcome?: string;
  severity?: string;
  ip_address?: string;
  user_agent?: string;
  session_id?: string;
  request_id?: string;
  details?: any;
  metadata?: any;
  old_data?: any;
  new_data?: any;
  created_at: string;
}

@Component({
  selector: 'app-audit-details-drawer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './audit-details-drawer.component.html',
  styleUrls: ['./audit-details-drawer.component.css']
})
export class AuditDetailsDrawerComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() auditEvent: AuditEvent | null = null;
  @Output() closeDrawer = new EventEmitter<void>();

  loading = false;
  error: string | null = null;

  constructor() {}

  ngOnInit(): void {
    // Component initialization
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Handle changes when drawer opens or audit event changes
    if (changes['isOpen'] && this.isOpen && this.auditEvent) {
      this.loading = false;
      this.error = null;
    }
  }

  onClose(): void {
    this.closeDrawer.emit();
  }

  onOverlayClick(event: Event): void {
    // Close drawer when clicking on overlay (not on drawer content)
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  getEventTypeIcon(): string {
    if (!this.auditEvent) return 'activity';
    
    switch (this.auditEvent.event_type) {
      case 'user_operation':
        return 'user';
      case 'organization_operation':
        return 'building';
      case 'role_operation':
        return 'shield';
      case 'permission_operation':
        return 'key';
      case 'api_request':
        return 'globe';
      case 'authentication':
        return 'lock';
      case 'system_operation':
        return 'settings';
      default:
        return 'activity';
    }
  }

  getOutcomeColor(): string {
    if (!this.auditEvent) return 'gray';
    
    switch (this.auditEvent.outcome) {
      case 'success':
        return 'green';
      case 'failure':
        return 'red';
      case 'warning':
        return 'yellow';
      default:
        return 'gray';
    }
  }

  getSeverityColor(): string {
    if (!this.auditEvent) return 'gray';
    
    switch (this.auditEvent.severity) {
      case 'critical':
        return 'red';
      case 'high':
        return 'orange';
      case 'medium':
        return 'yellow';
      case 'low':
        return 'blue';
      case 'info':
        return 'gray';
      default:
        return 'gray';
    }
  }

  formatTimestamp(timestamp: string): string {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleString();
  }

  formatJson(obj: any): string {
    if (!obj) return 'N/A';
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      // Could add a toast notification here
      console.log('Copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy to clipboard:', err);
    });
  }
}
