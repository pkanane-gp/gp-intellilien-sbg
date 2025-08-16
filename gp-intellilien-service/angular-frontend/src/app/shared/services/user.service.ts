import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';

export interface InviteUserRequest {
  email: string;
  full_name: string;
  organization_id: string;
  role_id: number;
  metadata?: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  organization_id: string;
  organization_name: string;
  role_id: number;
  role_name: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface UsersResponse {
  success: boolean;
  data: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface Role {
  id: number;
  name: string;
  description: string;
}

export interface InviteUserResponse {
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    full_name: string;
    organization_id: string;
    role_id: number;
  };
  error?: string;
}

export interface UpdateUserRequest {
  full_name?: string;
  role_id?: number;
  is_active?: boolean;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly apiUrl = 'http://127.0.0.1:54321/functions/v1/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return this.authService.getAuthHeaders();
  }

  // Invite user via email
  inviteUser(inviteData: InviteUserRequest): Observable<InviteUserResponse> {
    return this.http.post<InviteUserResponse>(`${this.apiUrl}/users/invite`, inviteData, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Get all users with pagination and filtering
  getUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    organization_id?: string;
    role_id?: number;
    is_active?: boolean;
  }): Observable<UsersResponse> {
    let queryParams = '';
    if (params) {
      const searchParams = new URLSearchParams();
      if (params.page) searchParams.set('page', params.page.toString());
      if (params.limit) searchParams.set('limit', params.limit.toString());
      if (params.search) searchParams.set('search', params.search);
      if (params.organization_id) searchParams.set('organization_id', params.organization_id);
      if (params.role_id) searchParams.set('role_id', params.role_id.toString());
      if (params.is_active !== undefined) searchParams.set('is_active', params.is_active.toString());
      queryParams = searchParams.toString() ? `?${searchParams.toString()}` : '';
    }

    return this.http.get<UsersResponse>(`${this.apiUrl}/users${queryParams}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Get user by ID
  getUser(userId: string): Observable<{success: boolean; user: User}> {
    return this.http.get<{success: boolean; user: User}>(`${this.apiUrl}/users/${userId}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Update user
  updateUser(userId: string, updateData: UpdateUserRequest): Observable<ApiResponse> {
    return this.http.put<ApiResponse>(`${this.apiUrl}/users/${userId}`, updateData, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Activate user
  activateUser(userId: string): Observable<ApiResponse> {
    return this.updateUser(userId, { is_active: true });
  }

  // Deactivate user (soft delete)
  deactivateUser(userId: string): Observable<ApiResponse> {
    return this.http.delete<ApiResponse>(`${this.apiUrl}/users/${userId}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Get available roles
  getRoles(): Observable<{success: boolean; roles: Role[]}> {
    return this.http.get<{success: boolean; roles: Role[]}>(`${this.apiUrl}/roles`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

  // Resend invitation
  resendInvitation(userId: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/users/${userId}/resend-invitation`, {}, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => throwError(() => error))
    );
  }

}