import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';
import { environment } from '../../../environments/environment';

export interface Role {
  role_id: string;
  name: string;
  description: string;
  is_system_role: boolean;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

// API response interface (what comes from the backend)
interface ApiRole {
  role_id: number;
  name: string;
  description: string;
  is_system_role: boolean;
  created_at: string;
}

export interface CreateRoleRequest {
  name: string;
  description: string;
  is_system_role: boolean;
}

export interface UpdateRoleRequest {
  name: string;
  description: string;
  is_system_role: boolean;
}

export interface RoleResponse {
  success: boolean;
  role?: ApiRole;
  roles?: ApiRole[];
  message?: string;
  error?: string;
}

// Settings interfaces
export interface SettingDefinition {
  setting_id: number;
  key: string;
  name: string;
  description: string;
  data_type: 'string' | 'number' | 'boolean' | 'email' | 'url' | 'json';
  default_value: string;
  validation_rules: any;
  is_organization_overridable: boolean;
  is_sensitive: boolean;
  display_order: number;
}

export interface SettingCategory {
  category_id: number;
  name: string;
  description: string;
  display_order: number;
  setting_definitions: SettingDefinition[];
}

export interface SystemSetting {
  setting_id: number;
  value: string;
  updated_by?: string;
  updated_at?: string;
}

export interface OrganizationSetting {
  setting_id: number;
  organization_id: string;
  value: string;
  updated_by?: string;
  updated_at?: string;
}

export interface SettingCategoriesResponse {
  success: boolean;
  categories: SettingCategory[];
  error?: string;
}

export interface SystemSettingsResponse {
  success: boolean;
  settings: SystemSetting[];
  error?: string;
}

export interface OrganizationSettingsResponse {
  success: boolean;
  settings: OrganizationSetting[];
  error?: string;
}

export interface UpdateSettingRequest {
  setting_id: number;
  value: string;
}

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private readonly apiUrl = `${environment.supabaseUrl}/functions/v1/api`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return this.authService.getAuthHeaders();
  }

  // Role management methods
  getRoles(): Observable<Role[]> {
    return this.http.get<RoleResponse>(`${this.apiUrl}/roles`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        // Map API response to frontend interface
        const apiRoles = response.roles || [];
        return apiRoles.map((apiRole: ApiRole): Role => ({
          role_id: apiRole.role_id.toString(),
          name: apiRole.name,
          description: apiRole.description || '',
          is_system_role: apiRole.is_system_role,
          organization_id: '', // Not provided by API, will be set by context
          created_at: apiRole.created_at,
          updated_at: apiRole.created_at // API doesn't provide updated_at, use created_at
        }));
      }),
      catchError(error => {
        console.error('Failed to load roles:', error);
        return throwError(() => error);
      })
    );
  }

  createRole(roleData: CreateRoleRequest): Observable<Role> {
    return this.http.post<RoleResponse>(`${this.apiUrl}/roles`, roleData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success && response.role) {
          const apiRole = response.role;
          return {
            role_id: apiRole.role_id.toString(),
            name: apiRole.name,
            description: apiRole.description || '',
            is_system_role: apiRole.is_system_role,
            organization_id: '',
            created_at: apiRole.created_at,
            updated_at: apiRole.created_at
          };
        }
        throw new Error(response.message || 'Failed to create role');
      }),
      catchError(error => {
        console.error('Failed to create role:', error);
        return throwError(() => error);
      })
    );
  }

  updateRole(roleId: string, roleData: UpdateRoleRequest): Observable<Role> {
    return this.http.put<RoleResponse>(`${this.apiUrl}/roles/${roleId}`, roleData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success && response.role) {
          const apiRole = response.role;
          return {
            role_id: apiRole.role_id.toString(),
            name: apiRole.name,
            description: apiRole.description || '',
            is_system_role: apiRole.is_system_role,
            organization_id: '',
            created_at: apiRole.created_at,
            updated_at: apiRole.created_at
          };
        }
        throw new Error(response.message || 'Failed to update role');
      }),
      catchError(error => {
        console.error('Failed to update role:', error);
        return throwError(() => error);
      })
    );
  }

  deleteRole(roleId: string): Observable<boolean> {
    return this.http.delete<RoleResponse>(`${this.apiUrl}/roles/${roleId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return true;
        }
        throw new Error(response.message || 'Failed to delete role');
      }),
      catchError(error => {
        console.error('Failed to delete role:', error);
        return throwError(() => error);
      })
    );
  }

  // Get roles for dropdown (simplified format)
  getRolesForDropdown(): Observable<{value: string, label: string}[]> {
    return this.getRoles().pipe(
      map(roles => roles.map(role => ({
        value: role.role_id,
        label: role.name
      })))
    );
  }

  // Settings management methods
  getSettingCategories(): Observable<SettingCategory[]> {
    return this.http.get<SettingCategoriesResponse>(`${this.apiUrl}/settings/categories`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.categories;
        }
        throw new Error(response.error || 'Failed to load setting categories');
      }),
      catchError(error => {
        console.error('Failed to load setting categories:', error);
        return throwError(() => error);
      })
    );
  }

  getSystemSettings(): Observable<SystemSetting[]> {
    return this.http.get<SystemSettingsResponse>(`${this.apiUrl}/settings/system`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.settings;
        }
        throw new Error(response.error || 'Failed to load system settings');
      }),
      catchError(error => {
        console.error('Failed to load system settings:', error);
        return throwError(() => error);
      })
    );
  }

  getOrganizationSettings(organizationId: string): Observable<OrganizationSetting[]> {
    return this.http.get<OrganizationSettingsResponse>(`${this.apiUrl}/settings/organization/${organizationId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.settings;
        }
        throw new Error(response.error || 'Failed to load organization settings');
      }),
      catchError(error => {
        console.error('Failed to load organization settings:', error);
        return throwError(() => error);
      })
    );
  }

  updateSystemSetting(settingData: UpdateSettingRequest): Observable<boolean> {
    return this.http.put<{success: boolean; error?: string}>(`${this.apiUrl}/settings/system`, settingData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return true;
        }
        throw new Error(response.error || 'Failed to update system setting');
      }),
      catchError(error => {
        console.error('Failed to update system setting:', error);
        return throwError(() => error);
      })
    );
  }

  updateOrganizationSetting(organizationId: string, settingData: UpdateSettingRequest): Observable<boolean> {
    return this.http.put<{success: boolean; error?: string}>(`${this.apiUrl}/settings/organization/${organizationId}`, settingData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return true;
        }
        throw new Error(response.error || 'Failed to update organization setting');
      }),
      catchError(error => {
        console.error('Failed to update organization setting:', error);
        return throwError(() => error);
      })
    );
  }
}
