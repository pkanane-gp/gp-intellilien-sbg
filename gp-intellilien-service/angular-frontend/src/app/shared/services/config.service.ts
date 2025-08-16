import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface SessionConfig {
  inactivityTimeoutMinutes: number;
  warningBeforeTimeoutMinutes: number;
  storageInitDelayMs: number;
}

export interface AppConfig {
  environment: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  hcaptchaSiteKey: string;
  ssr: boolean;
  session: SessionConfig;
  mfa: {
    codeLength: number;
    sessionTimeoutMinutes: number;
    maxRetries: number;
  };
}

/**
 * Configuration Service
 * 
 * Provides centralized access to application configuration.
 * Values are loaded from environment variables at build time.
 */
@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  private readonly config: AppConfig;

  constructor() {
    this.config = environment as AppConfig;
  }

  /**
   * Get session timeout configuration
   */
  getSessionConfig(): SessionConfig {
    return {
      inactivityTimeoutMinutes: this.config.session?.inactivityTimeoutMinutes || 5,
      warningBeforeTimeoutMinutes: this.config.session?.warningBeforeTimeoutMinutes || 3,
      storageInitDelayMs: this.config.session?.storageInitDelayMs || 0
    };
  }

  /**
   * Get session inactivity timeout in minutes
   */
  getSessionTimeoutMinutes(): number {
    return this.getSessionConfig().inactivityTimeoutMinutes;
  }

  /**
   * Get session warning time in minutes (how many minutes before timeout to show warning)
   */
  getSessionWarningMinutes(): number {
    return this.getSessionConfig().warningBeforeTimeoutMinutes;
  }

  /**
   * Get session timeout in milliseconds
   */
  getSessionTimeoutMs(): number {
    return this.getSessionTimeoutMinutes() * 60 * 1000;
  }

  /**
   * Get session warning time in milliseconds (when to show warning)
   */
  getSessionWarningMs(): number {
    const timeoutMinutes = this.getSessionTimeoutMinutes();
    const warningMinutes = this.getSessionWarningMinutes();
    return (timeoutMinutes - warningMinutes) * 60 * 1000;
  }

  /**
   * Get MFA configuration
   */
  getMfaConfig() {
    return this.config.mfa || {
      codeLength: 6,
      sessionTimeoutMinutes: 5,
      maxRetries: 3
    };
  }

  /**
   * Get Supabase configuration
   */
  getSupabaseConfig() {
    return {
      url: this.config.supabaseUrl,
      anonKey: this.config.supabaseAnonKey
    };
  }

  /**
   * Get hCaptcha site key
   */
  getHcaptchaSiteKey(): string {
    return this.config.hcaptchaSiteKey;
  }

  /**
   * Check if SSR is enabled
   */
  isSSR(): boolean {
    return this.config.ssr || false;
  }

  /**
   * Get environment name
   */
  getEnvironment(): string {
    return this.config.environment || 'development';
  }

  /**
   * Validate session configuration
   */
  validateSessionConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const sessionConfig = this.getSessionConfig();

    if (sessionConfig.inactivityTimeoutMinutes < 1) {
      errors.push('Session timeout must be at least 1 minute');
    }

    if (sessionConfig.warningBeforeTimeoutMinutes >= sessionConfig.inactivityTimeoutMinutes) {
      errors.push('Warning time must be less than session timeout');
    }

    if (sessionConfig.warningBeforeTimeoutMinutes < 1) {
      errors.push('Warning time must be at least 1 minute');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}