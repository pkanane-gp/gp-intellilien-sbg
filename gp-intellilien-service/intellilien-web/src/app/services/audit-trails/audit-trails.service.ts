import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AuditEvent {
  id: number;
  eventType: string;
  description: string;
  entityType: string;
  entityId: number | null;
  status: string;
  timestamp: string;
  details: any;
  userId: string | null;
  userEmail: string | null;
  ipAddress: string | null;
}

export interface AuditEventsResponse {
  events: AuditEvent[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface AuditEventFilters {
  page?: number;
  limit?: number;
  search?: string;
  event_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuditTrailsService {
  private baseUrl = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  getAuditEvents(filters: AuditEventFilters = {}): Observable<AuditEventsResponse> {
    let params = new HttpParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, value.toString());
      }
    });

    return this.http.get<AuditEventsResponse>(`${this.baseUrl}/audit-trails`, { params });
  }

  getAuditEventById(id: number): Observable<AuditEvent> {
    return this.http.get<AuditEvent>(`${this.baseUrl}/audit-trails/${id}`);
  }

  getAuditStats(): Observable<{
    total: number;
    todayCount: number;
    successCount: number;
    failedCount: number;
    pendingCount: number;
  }> {
    return this.http.get<{
      total: number;
      todayCount: number;
      successCount: number;
      failedCount: number;
      pendingCount: number;
    }>(`${this.baseUrl}/audit-trails/stats`);
  }
}