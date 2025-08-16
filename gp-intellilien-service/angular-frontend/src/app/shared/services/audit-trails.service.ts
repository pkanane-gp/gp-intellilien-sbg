import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';
import { environment } from '../../../environments/environment';

export interface AuditLog {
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

export interface AuditLogFilters {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  event_type?: string;
  event_category?: string;
  resource_type?: string;
  user_id?: string;
  outcome?: string;
  severity?: string;
  date_from?: string;
  date_to?: string;
  organization_id?: string;
}

export interface AuditLogsResponse {
  success: boolean;
  events: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuditTrailsService {
  private apiUrl = `${environment.supabaseUrl}/functions/v1/api`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  getAuditLogs(filters: AuditLogFilters = {}): Observable<AuditLogsResponse> {
    let params = new HttpParams();

    // Add pagination
    if (filters.page) {
      params = params.set('page', filters.page.toString());
    }
    if (filters.limit) {
      params = params.set('limit', filters.limit.toString());
    }

    // Add search and filters
    if (filters.search) {
      params = params.set('search', filters.search);
    }
    if (filters.action) {
      params = params.set('action', filters.action);
    }
    if (filters.event_type) {
      params = params.set('event_type', filters.event_type);
    }
    if (filters.event_category) {
      params = params.set('event_category', filters.event_category);
    }
    if (filters.resource_type) {
      params = params.set('resource_type', filters.resource_type);
    }
    if (filters.user_id) {
      params = params.set('user_id', filters.user_id);
    }
    if (filters.outcome) {
      params = params.set('outcome', filters.outcome);
    }
    if (filters.severity) {
      params = params.set('severity', filters.severity);
    }
    if (filters.date_from) {
      params = params.set('date_from', filters.date_from);
    }
    if (filters.date_to) {
      params = params.set('date_to', filters.date_to);
    }
    if (filters.organization_id) {
      params = params.set('organization_id', filters.organization_id);
    }

    return this.http.get<AuditLogsResponse>(`${this.apiUrl}/audit/events`, {
      headers: this.getHeaders(),
      params: params
    }).pipe(
      map(response => {
        if (response.success) {
          return response;
        }
        throw new Error(response.error || 'Failed to load audit logs');
      }),
      catchError(error => {
        console.error('Failed to load audit logs:', error);
        return throwError(() => error);
      })
    );
  }

  getAuditLogById(logId: string): Observable<AuditLog> {
    return this.http.get<{success: boolean; log: AuditLog; error?: string}>(`${this.apiUrl}/audit-logs/${logId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.log;
        }
        throw new Error(response.error || 'Failed to load audit log');
      }),
      catchError(error => {
        console.error('Failed to load audit log:', error);
        return throwError(() => error);
      })
    );
  }

  getAuditLogsByResource(resource: string, resourceId: string): Observable<AuditLog[]> {
    const params = new HttpParams()
      .set('resource', resource)
      .set('resource_id', resourceId);

    return this.http.get<AuditLogsResponse>(`${this.apiUrl}/audit-logs`, {
      headers: this.getHeaders(),
      params: params
    }).pipe(
      map(response => {
        if (response.success) {
          return response.events;
        }
        throw new Error(response.error || 'Failed to load audit logs');
      }),
      catchError(error => {
        console.error('Failed to load audit logs by resource:', error);
        return throwError(() => error);
      })
    );
  }

  getAuditLogsByUser(userId: string): Observable<AuditLog[]> {
    const params = new HttpParams().set('user_id', userId);

    return this.http.get<AuditLogsResponse>(`${this.apiUrl}/audit-logs`, {
      headers: this.getHeaders(),
      params: params
    }).pipe(
      map(response => {
        if (response.success) {
          return response.events;
        }
        throw new Error(response.error || 'Failed to load audit logs');
      }),
      catchError(error => {
        console.error('Failed to load audit logs by user:', error);
        return throwError(() => error);
      })
    );
  }

  exportAuditLogs(filters: AuditLogFilters = {}): Observable<Blob> {
    let params = new HttpParams();
    
    // Add filters for export
    if (filters.search) {
      params = params.set('search', filters.search);
    }
    if (filters.action) {
      params = params.set('action', filters.action);
    }
    if (filters.resource_type) {
      params = params.set('resource_type', filters.resource_type);
    }
    if (filters.user_id) {
      params = params.set('user_id', filters.user_id);
    }
    if (filters.date_from) {
      params = params.set('date_from', filters.date_from);
    }
    if (filters.date_to) {
      params = params.set('date_to', filters.date_to);
    }
    if (filters.organization_id) {
      params = params.set('organization_id', filters.organization_id);
    }

    return this.http.get(`${this.apiUrl}/audit/events/export`, {
      headers: this.getHeaders(),
      params: params,
      responseType: 'blob'
    }).pipe(
      catchError(error => {
        console.error('Failed to export audit logs:', error);
        return throwError(() => error);
      })
    );
  }
}
