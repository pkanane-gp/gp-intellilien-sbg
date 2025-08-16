import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from './auth/auth.service';
import { environment } from '../../../environments/environment';

export interface SettingCategory {
  category_id: number;
  name: string;
  description: string;
  display_order: number;
  setting_definitions: SettingDefinition[];
}

export interface SettingDefinition {
  setting_id: number;
  key: string;
  name: string;
  description: string;
  data_type: 'string' | 'number' | 'boolean' | 'json' | 'email' | 'url' | 'duration';
  default_value: string;
  validation_rules: any;
  is_organization_overridable: boolean;
  is_sensitive: boolean;
  display_order: number;
}

export interface Setting {
  setting_id: number;
  value: string;
  updated_at: string;
  setting_definitions: SettingDefinition;
}

export interface EmailTemplate {
  template_id: number;
  template_key: string;
  name: string;
  description: string;
  subject_template: string;
  body_template: string;
  variables: any;
  is_system_template: boolean;
  is_active: boolean;
}

export interface UpdateSettingRequest {
  setting_id: number;
  value: string;
  organization_id?: string;
}

export interface UpdateEmailTemplateRequest {
  template_id: number;
  subject_template?: string;
  body_template?: string;
  organization_id?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SystemSettingsService {
  private readonly apiUrl = `${environment.supabaseUrl}/functions/v1/api/settings`;
  
  // Cache for settings
  private systemSettingsSubject = new BehaviorSubject<Setting[]>([]);
  private organizationSettingsSubject = new BehaviorSubject<Setting[]>([]);
  private categoriesSubject = new BehaviorSubject<SettingCategory[]>([]);
  
  public systemSettings$ = this.systemSettingsSubject.asObservable();
  public organizationSettings$ = this.organizationSettingsSubject.asObservable();
  public categories$ = this.categoriesSubject.asObservable();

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

  // Get all setting categories with definitions
  getCategories(): Observable<SettingCategory[]> {
    return this.http.get<any>(`${this.apiUrl}/categories`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response.success) {
            this.categoriesSubject.next(response.categories);
            return response.categories;
          }
          throw new Error(response.error || 'Failed to fetch categories');
        }),
        catchError(error => {
          console.error('Error fetching setting categories:', error);
          return throwError(() => error);
        })
      );
  }

  // Get system-wide settings
  getSystemSettings(): Observable<Setting[]> {
    return this.http.get<any>(`${this.apiUrl}/system`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response.success) {
            this.systemSettingsSubject.next(response.settings);
            return response.settings;
          }
          throw new Error(response.error || 'Failed to fetch system settings');
        }),
        catchError(error => {
          console.error('Error fetching system settings:', error);
          return throwError(() => error);
        })
      );
  }

  // Get organization-specific settings
  getOrganizationSettings(organizationId: string): Observable<Setting[]> {
    return this.http.get<any>(`${this.apiUrl}/organization/${organizationId}`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response.success) {
            this.organizationSettingsSubject.next(response.settings);
            return response.settings;
          }
          throw new Error(response.error || 'Failed to fetch organization settings');
        }),
        catchError(error => {
          console.error('Error fetching organization settings:', error);
          return throwError(() => error);
        })
      );
  }

  // Update system setting
  updateSystemSetting(request: UpdateSettingRequest): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/system`, request, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response.success) {
            // Refresh system settings cache
            this.getSystemSettings().subscribe();
            return response;
          }
          throw new Error(response.error || 'Failed to update system setting');
        }),
        catchError(error => {
          console.error('Error updating system setting:', error);
          return throwError(() => error);
        })
      );
  }

  // Update organization setting
  updateOrganizationSetting(request: UpdateSettingRequest): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/organization`, request, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response.success) {
            // Refresh organization settings cache if organization_id is available
            if (request.organization_id) {
              this.getOrganizationSettings(request.organization_id).subscribe();
            }
            return response;
          }
          throw new Error(response.error || 'Failed to update organization setting');
        }),
        catchError(error => {
          console.error('Error updating organization setting:', error);
          return throwError(() => error);
        })
      );
  }

  // Get email templates
  getEmailTemplates(): Observable<EmailTemplate[]> {
    return this.http.get<any>(`${this.apiUrl}/email-templates`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response.success) {
            return response.templates;
          }
          throw new Error(response.error || 'Failed to fetch email templates');
        }),
        catchError(error => {
          console.error('Error fetching email templates:', error);
          return throwError(() => error);
        })
      );
  }

  // Helper methods for common settings
  getSettingValue(settings: Setting[], key: string): string | null {
    const setting = settings.find(s => s.setting_definitions.key === key);
    return setting ? setting.value : null;
  }

  getSettingValueAsNumber(settings: Setting[], key: string): number | null {
    const value = this.getSettingValue(settings, key);
    return value ? parseInt(value, 10) : null;
  }

  getSettingValueAsBoolean(settings: Setting[], key: string): boolean | null {
    const value = this.getSettingValue(settings, key);
    return value ? value.toLowerCase() === 'true' : null;
  }

  // Convenience methods for common settings
  getSessionTimeout(organizationId?: string): Observable<number> {
    const settingsObservable = organizationId 
      ? this.getOrganizationSettings(organizationId)
      : this.getSystemSettings();
    
    return settingsObservable.pipe(
      map(settings => {
        const timeout = this.getSettingValueAsNumber(settings, 'session_timeout_minutes');
        return timeout || 15; // Default to 15 minutes
      })
    );
  }

  getRateLimitSettings(organizationId?: string): Observable<{maxAttempts: number, windowMinutes: number, blockDurationMinutes: number}> {
    const settingsObservable = organizationId 
      ? this.getOrganizationSettings(organizationId)
      : this.getSystemSettings();
    
    return settingsObservable.pipe(
      map(settings => ({
        maxAttempts: this.getSettingValueAsNumber(settings, 'rate_limit_login_attempts') || 5,
        windowMinutes: this.getSettingValueAsNumber(settings, 'rate_limit_window_minutes') || 10,
        blockDurationMinutes: this.getSettingValueAsNumber(settings, 'rate_limit_block_duration_minutes') || 30
      }))
    );
  }

  getPasswordPolicy(organizationId?: string): Observable<{
    minLength: number,
    requireUppercase: boolean,
    requireLowercase: boolean,
    requireNumbers: boolean,
    requireSymbols: boolean
  }> {
    const settingsObservable = organizationId 
      ? this.getOrganizationSettings(organizationId)
      : this.getSystemSettings();
    
    return settingsObservable.pipe(
      map(settings => ({
        minLength: this.getSettingValueAsNumber(settings, 'password_min_length') || 8,
        requireUppercase: this.getSettingValueAsBoolean(settings, 'password_require_uppercase') || true,
        requireLowercase: this.getSettingValueAsBoolean(settings, 'password_require_lowercase') || true,
        requireNumbers: this.getSettingValueAsBoolean(settings, 'password_require_numbers') || true,
        requireSymbols: this.getSettingValueAsBoolean(settings, 'password_require_symbols') || false
      }))
    );
  }

  isMfaRequired(organizationId?: string): Observable<boolean> {
    const settingsObservable = organizationId 
      ? this.getOrganizationSettings(organizationId)
      : this.getSystemSettings();
    
    return settingsObservable.pipe(
      map(settings => {
        const required = this.getSettingValueAsBoolean(settings, 'mfa_required');
        return required !== null ? required : true; // Default to true for financial app
      })
    );
  }
}
