import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';
import {
  Organization,
  ApiListResponse,
  ApiResponse,
  CreateOrganizationRequest,
  UpdateOrganizationRequest
} from '../types/database.types';

export interface CSVUploadResult {
  success: boolean;
  message: string;
  processed_rows: number;
  errors: string[];
  organization_id?: number;
  organization_name?: string;
  file_stored?: boolean;
  file_name?: string;
}

export interface CSVUploadHistory {
  id: number;
  file_name: string;
  file_size: number;
  rows_processed: number;
  rows_failed: number;
  upload_status: 'pending' | 'processing' | 'completed' | 'failed';
  error_details: any;
  uploaded_by_email: string;
  created_at: string;
  completed_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrganizationService {
  private readonly apiUrl = 'http://127.0.0.1:54321/functions/v1/api';
  private readonly csvUploadUrl = 'http://127.0.0.1:54321/functions/v1/csv-permission-upload';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return this.authService.getAuthHeaders();
  }

  // Get all organizations
  getOrganizations(): Observable<Organization[]> {
    return this.http.get<{success: boolean, organizations: Organization[], count: number}>(`${this.apiUrl}/organizations`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => response.organizations || []),
      catchError(error => throwError(() => error))
    );
  }

  // Get organization by ID
  getOrganization(id: number): Observable<Organization> {
    return this.http.get<Organization>(`${this.apiUrl}/organizations/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Create new organization
  createOrganization(organization: CreateOrganizationRequest): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/organizations`, organization, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Delete organization
  deleteOrganization(organizationId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/organizations/${organizationId}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Update organization
  updateOrganization(id: number, updates: Partial<Organization>): Observable<Organization> {
    return this.http.put<Organization>(`${this.apiUrl}/organizations/${id}`, updates, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }



  // Upload CSV for permission configuration
  uploadPermissionCSV(organizationId: number, csvFile: File): Observable<CSVUploadResult> {
    return new Observable(observer => {
      this.readFileAsText(csvFile).then(csvContent => {
        const payload = {
          organization_id: organizationId,
          csv_content: csvContent,
          file_name: csvFile.name
        };

        this.http.post<CSVUploadResult>(this.csvUploadUrl, payload, {
          headers: this.getHeaders()
        }).subscribe({
          next: (result) => {
            observer.next(result);
            observer.complete();
          },
          error: (error) => {
            observer.error(error);
          }
        });
      }).catch(error => {
        observer.error(error);
      });
    });
  }

  private readFileAsText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  // Get CSV upload history for organization
  getCSVUploadHistory(organizationId: number): Observable<CSVUploadHistory[]> {
    return this.http.get<CSVUploadHistory[]>(`${this.apiUrl}/organizations/${organizationId}/csv-history`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Generate CSV template
  generateCSVTemplate(): Observable<string> {
    return this.http.get(`${this.apiUrl}/permissions/csv-template`, {
      headers: this.getHeaders(),
      responseType: 'text'
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Download CSV template
  downloadCSVTemplate(): void {
    this.generateCSVTemplate().subscribe({
      next: (csvContent) => {
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'permission-template.csv';
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Failed to generate CSV template:', error);
      }
    });
  }

  // Get available permissions for CSV reference
  getAvailablePermissions(): Observable<any[]> {
    return this.http.get<{success: boolean, permissions: any[]}>(`${this.apiUrl}/permissions`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => response.permissions || []),
      catchError(error => {
        console.error('Failed to load permissions:', error);
        return throwError(() => error);
      })
    );
  }

  // Get available API routes for CSV reference
  getAvailableRoutes(): Observable<any[]> {
    return this.http.get<{success: boolean, routes: any[]}>(`${this.apiUrl}/permissions/routes`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => response.routes || []),
      catchError(error => {
        console.error('Failed to load routes:', error);
        return throwError(() => error);
      })
    );
  }
}
