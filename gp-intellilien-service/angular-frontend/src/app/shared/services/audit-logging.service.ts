import { Injectable, Inject, PLATFORM_ID, Injector } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';

export interface AuditEventRequest {
  event_type: string;
  event_category: string;
  action: string;
  outcome: 'success' | 'failure' | 'partial';
  severity?: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  resource_type?: string;
  resource_id?: string;
  details?: any;
  metadata?: any;
}

@Injectable({
  providedIn: 'root'
})
export class AuditLoggingService {
  private apiUrl = `${environment.supabaseUrl}/functions/v1/api`;
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  /**
   * Log an audit event to the audit_events table
   */
  logEvent(event: AuditEventRequest): Observable<any> {
    // SSR Guard: Return empty observable during server-side rendering
    if (!this.isBrowser) {
      return of(null);
    }

    // Let the AuthInterceptor handle adding the Authorization header automatically
    return this.http.post(`${this.apiUrl}/audit/log`, event)
      .pipe(
        catchError(error => {
          console.error('Failed to log audit event:', error);
          return of(null);
        })
      );
  }

  /**
   * Log authentication events (login, logout, etc.)
   */
  logAuthenticationEvent(action: string, outcome: 'success' | 'failure', details?: any): Observable<any> {
    return this.logEvent({
      event_type: 'authentication_request',
      event_category: 'authentication',
      action,
      outcome,
      severity: outcome === 'failure' ? 'warning' : 'info',
      details: {
        ...details,
        authentication_method: 'password',
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Log navigation events
   */
  logNavigationEvent(route: string, details?: any): Observable<any> {
    return this.logEvent({
      event_type: 'data_access',
      event_category: 'data_access',
      action: 'navigate',
      outcome: 'success',
      severity: 'debug',
      resource_type: 'page',
      resource_id: route,
      details: {
        ...details,
        route,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Log user actions (create, update, delete, etc.)
   */
  logUserAction(action: string, resourceType: string, resourceId?: string, outcome: 'success' | 'failure' = 'success', details?: any): Observable<any> {
    return this.logEvent({
      event_type: 'user_operation',
      event_category: 'user_management',
      action,
      outcome,
      severity: outcome === 'failure' ? 'warning' : 'info',
      resource_type: resourceType,
      resource_id: resourceId,
      details: {
        ...details,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Log security events
   */
  logSecurityEvent(action: string, outcome: 'success' | 'failure', details?: any): Observable<any> {
    return this.logEvent({
      event_type: 'security_event',
      event_category: 'security',
      action,
      outcome,
      severity: outcome === 'failure' ? 'error' : 'warning',
      details: {
        ...details,
        timestamp: new Date().toISOString()
      }
    });
  }

  /**
   * Log system events
   */
  logSystemEvent(action: string, outcome: 'success' | 'failure', details?: any): Observable<any> {
    return this.logEvent({
      event_type: 'system_operation',
      event_category: 'system',
      action,
      outcome,
      severity: 'info',
      details: {
        ...details,
        timestamp: new Date().toISOString()
      }
    });
  }
}
