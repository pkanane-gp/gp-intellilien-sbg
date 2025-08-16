import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth/auth.service';

export interface Role {
  role_id: number;
  name: string;
  description: string;
  is_system_role: boolean;
  created_at: string;
  permissions?: Permission[];
}

export interface Permission {
  permission_id: number;
  name: string;
  description: string;
  resource: string;
  action: string;
  created_at: string;
}

export interface RolePermissionOverride {
  id: number;
  organization_id: string;
  role_id: number;
  permission_id: number;
  is_granted: boolean;
  created_at: string;
  updated_at: string;
}

export interface RolesResponse {
  success: boolean;
  roles: Role[];
  count: number;
}

export interface PermissionsResponse {
  success: boolean;
  permissions: Permission[];
  count: number;
}

@Injectable({
  providedIn: 'root'
})
export class RolesService {
  private apiUrl = `${environment.supabaseUrl}/functions/v1/api`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return this.authService.getAuthHeaders();
  }

  /**
   * Get all roles (includes system roles by default)
   */
  getRoles(excludeSystemRoles: boolean = false): Observable<Role[]> {
    const params = excludeSystemRoles ? '?exclude_system=true' : '';
    
    return this.http.get<RolesResponse>(`${this.apiUrl}/roles${params}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.roles;
        } else {
          throw new Error('Failed to fetch roles');
        }
      }),
      catchError(error => {
        console.error('Error fetching roles:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get a specific role by ID
   */
  getRole(roleId: number): Observable<Role> {
    return this.http.get<{success: boolean, role: Role}>(`${this.apiUrl}/roles/${roleId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.role;
        } else {
          throw new Error('Failed to fetch role');
        }
      }),
      catchError(error => {
        console.error('Error fetching role:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get role permissions for a specific organization
   */
  getRolePermissions(roleId: number, organizationId: string): Observable<Permission[]> {
    return this.http.get<{success: boolean, permissions: Permission[]}>(`${this.apiUrl}/roles/${roleId}/permissions/${organizationId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.permissions;
        } else {
          throw new Error('Failed to fetch role permissions');
        }
      }),
      catchError(error => {
        console.error('Error fetching role permissions:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Set organization-specific permission override
   */
  setPermissionOverride(roleId: number, organizationId: string, permissionId: number, isGranted: boolean): Observable<RolePermissionOverride> {
    const body = {
      permission_id: permissionId,
      is_granted: isGranted
    };

    return this.http.post<{success: boolean, override: RolePermissionOverride}>(`${this.apiUrl}/roles/${roleId}/permissions/${organizationId}`, body, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.override;
        } else {
          throw new Error('Failed to set permission override');
        }
      }),
      catchError(error => {
        console.error('Error setting permission override:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Remove organization-specific permission override
   */
  removePermissionOverride(roleId: number, organizationId: string, permissionId: number): Observable<void> {
    return this.http.delete<{success: boolean, message: string}>(`${this.apiUrl}/roles/${roleId}/permissions/${organizationId}/${permissionId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (!response.success) {
          throw new Error('Failed to remove permission override');
        }
      }),
      catchError(error => {
        console.error('Error removing permission override:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get all permissions
   */
  getPermissions(): Observable<Permission[]> {
    return this.http.get<PermissionsResponse>(`${this.apiUrl}/permissions`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.permissions;
        } else {
          throw new Error('Failed to fetch permissions');
        }
      }),
      catchError(error => {
        console.error('Error fetching permissions:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Create a new role
   */
  createRole(roleData: {name: string, description?: string}): Observable<Role> {
    return this.http.post<{success: boolean, role: Role}>(`${this.apiUrl}/roles`, roleData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.role;
        } else {
          throw new Error('Failed to create role');
        }
      }),
      catchError(error => {
        console.error('Error creating role:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Update a role
   */
  updateRole(roleId: number, roleData: {name?: string, description?: string}): Observable<Role> {
    return this.http.put<{success: boolean, role: Role}>(`${this.apiUrl}/roles/${roleId}`, roleData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (response.success) {
          return response.role;
        } else {
          throw new Error('Failed to update role');
        }
      }),
      catchError(error => {
        console.error('Error updating role:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Delete a role
   */
  deleteRole(roleId: number): Observable<void> {
    return this.http.delete<{success: boolean, message: string}>(`${this.apiUrl}/roles/${roleId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        if (!response.success) {
          throw new Error('Failed to delete role');
        }
      }),
      catchError(error => {
        console.error('Error deleting role:', error);
        return throwError(() => error);
      })
    );
  }
}
