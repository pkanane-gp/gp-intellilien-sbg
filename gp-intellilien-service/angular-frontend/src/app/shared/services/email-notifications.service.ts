import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';

export interface EmailNotification {
  id: number;
  recipientGroup: string;
  recipientEmails: string | null;
  subject: string;
  body: string;
  templateName: string | null;
  templateVariables: string | null;
  status: 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'CANCELLED';
  createdAt: string;
  scheduledAt: string | null;
  sentAt: string | null;
  retryCount: number;
  maxRetries: number;
  errorMessage: string | null;
  relatedEntityType: string | null;
  relatedEntityId: number | null;
}

export interface EmailNotificationsResponse {
  notifications: EmailNotification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface EmailNotificationFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  recipient_group?: string;
  date_from?: string;
  date_to?: string;
}

@Injectable({
  providedIn: 'root'
})
export class EmailNotificationsService {
  private baseUrl: string;

  constructor(
    private http: HttpClient,
    private configService: ConfigService
  ) {
    this.baseUrl = this.configService.getApiUrl();
  }

  getEmailNotifications(filters: EmailNotificationFilters = {}): Observable<EmailNotificationsResponse> {
    let params = new HttpParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, value.toString());
      }
    });

    return this.http.get<EmailNotificationsResponse>(`${this.baseUrl}/email-notifications`, { params });
  }

  getEmailNotificationById(id: number): Observable<EmailNotification> {
    return this.http.get<EmailNotification>(`${this.baseUrl}/email-notifications/${id}`);
  }

  retryEmailNotification(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.baseUrl}/email-notifications/${id}/retry`, {});
  }

  getEmailNotificationStats(): Observable<{
    total: number;
    pending: number;
    processing: number;
    sent: number;
    failed: number;
    cancelled: number;
  }> {
    return this.http.get<{
      total: number;
      pending: number;
      processing: number;
      sent: number;
      failed: number;
      cancelled: number;
    }>(`${this.baseUrl}/email-notifications/stats`);
  }
}