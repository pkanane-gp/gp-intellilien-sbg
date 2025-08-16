import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, from, of, BehaviorSubject } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Session } from '@supabase/supabase-js';
import { SupabaseService } from '../supabase.service';
import { AuthEventBusService } from './auth-event-bus.service';
import { AuthStateManagerService, User, AuthState } from './auth-state-manager.service';
import { AuditLoggingService } from '../audit-logging.service';
import { ConfigService } from '../config.service';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  user?: User;
  session?: Session;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SessionManagerService {
  private isBrowser: boolean;
  private sessionTimer: NodeJS.Timeout | null = null;
  private warningTimer: NodeJS.Timeout | null = null;
  private sessionTimeoutWarningSubject = new BehaviorSubject<boolean>(false);
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private lastActivity: number = Date.now();
  private isTrackingActivity = false;

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private supabaseService: SupabaseService,
    private eventBus: AuthEventBusService,
    private stateManager: AuthStateManagerService,
    private auditLoggingService: AuditLoggingService,
    private configService: ConfigService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.setupEventListeners();
    
    // Validate session configuration on startup
    const validation = this.configService.validateSessionConfig();
    if (!validation.valid) {
      console.error('❌ Invalid session configuration:', validation.errors);
    }
  }

  private setupEventListeners(): void {
    // Listen for MFA requirement to clear stored auth (prevent bypass)
    this.eventBus.on('CLEAR_STORED_AUTH_FOR_MFA').subscribe(() => {
      console.log('🔐 Clearing stored auth for MFA requirement - financial security compliance');
      if (this.isBrowser) {
        // Clear only the stored auth, but keep the current session active for MFA verification
        localStorage.removeItem('auth_token');
        localStorage.removeItem('current_user');
      }
    });
  }



  login(credentials: LoginRequest): Observable<{ success: boolean; session?: Session; message?: string }> {
    console.log('🔐 Attempting login for:', credentials.email);

    const supabase = this.supabaseService.getClient();
    if (!supabase) {
      return of({
        success: false,
        message: 'Supabase client not initialized'
      });
    }

    this.eventBus.emit({ type: 'LOGIN_STARTED', payload: { email: credentials.email } });

    return from(supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password
    })).pipe(
      map(({ data, error }) => {
        if (error || !data.session || !data.user) {
          console.error('❌ Login error:', error);
          this.eventBus.emit({
            type: 'LOGIN_FAILED',
            payload: { error: error?.message || 'Login failed' }
          });
          
          // Log failed login attempt
          this.auditLoggingService.logAuthenticationEvent(
            'login',
            'failure',
            {
              email: credentials.email,
              error_message: error?.message || 'Login failed',
              user_agent: navigator.userAgent,
              ip_address: 'client_side'
            }
          ).subscribe();

          return {
            success: false,
            message: error?.message || 'Login failed'
          };
        }

        // Log successful login
        this.auditLoggingService.logAuthenticationEvent(
          'login',
          'success',
          {
            email: credentials.email,
            user_id: data.user.id,
            user_agent: navigator.userAgent,
            ip_address: 'client_side'
          }
        ).subscribe();

        return {
          success: true,
          session: data.session,
          message: 'Login successful'
        };
      }),
      catchError(error => {
        console.error('❌ Login error:', error);
        this.eventBus.emit({
          type: 'LOGIN_FAILED',
          payload: { error: error.message || 'Login failed' }
        });

        // Log failed login attempt
        this.auditLoggingService.logAuthenticationEvent(
          'login',
          'failure',
          {
            email: credentials.email,
            error_message: error.message || 'Login failed',
            user_agent: navigator.userAgent,
            ip_address: 'client_side'
          }
        ).subscribe();

        return of({
          success: false,
          message: error.message || 'Login failed'
        });
      })
    );
  }

  logout(): Observable<{ success: boolean; message: string }> {
    console.log('🚪 Logging out user');

    // Get current user for audit logging before clearing
    const currentUser = this.stateManager.currentUser;

    const supabase = this.supabaseService.getClient();
    if (!supabase) {
      this.clearStoredAuth();
      
      // Log logout event
      if (currentUser) {
        this.auditLoggingService.logAuthenticationEvent(
          'logout',
          'success',
          {
            user_id: currentUser.id,
            email: currentUser.email,
            user_agent: navigator.userAgent,
            ip_address: 'client_side'
          }
        ).subscribe();
      }
      
      return of({ success: true, message: 'Logged out successfully' });
    }

    return from(supabase.auth.signOut()).pipe(
      map(() => {
        // Log logout event before clearing auth
        if (currentUser) {
          this.auditLoggingService.logAuthenticationEvent(
            'logout',
            'success',
            {
              user_id: currentUser.id,
              email: currentUser.email,
              user_agent: navigator.userAgent,
              ip_address: 'client_side'
            }
          ).subscribe();
        }

        this.clearStoredAuth();
        console.log('✅ Logout successful');
        return { success: true, message: 'Logged out successfully' };
      }),
      catchError(error => {
        console.error('❌ Logout error:', error);
        
        // Log logout attempt even if it failed
        if (currentUser) {
          this.auditLoggingService.logAuthenticationEvent(
            'logout',
            'failure',
            {
              user_id: currentUser.id,
              email: currentUser.email,
              error_message: error.message || 'Logout failed',
              user_agent: navigator.userAgent,
              ip_address: 'client_side'
            }
          ).subscribe();
        }
        
        // Clear local state even if Supabase logout fails
        this.clearStoredAuth();
        return of({ success: true, message: 'Logged out successfully' });
      })
    );
  }

  storeAuth(token: string, user: User): void {
    console.log('💾 Storing auth for user:', user.email);

    if (this.isBrowser) {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('current_user', JSON.stringify(user));
    }

    this.stateManager.setToken(token);
    this.stateManager.setUser(user);
    this.startActivityTracking();
  }

  clearStoredAuth(): void {
    if (this.isBrowser) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('current_user');
    }

    this.stateManager.clearAll();
    this.stopActivityTracking();
  }

  loadStoredAuth(): void {
    if (!this.isBrowser) {
      // SSR Server: Always unauthenticated, auth happens client-side
      this.stateManager.setState(AuthState.UNAUTHENTICATED);
      this.stateManager.setProfileLoaded(true);
      return;
    }

    // SSR Client: Immediate check with fallback for hydration issues
    const attemptStorageLoad = () => {
      try {
        const token = localStorage.getItem('auth_token');
        const userStr = localStorage.getItem('current_user');

        if (token && userStr) {
          const user = JSON.parse(userStr);
          this.stateManager.setToken(token);
          this.stateManager.setUser(user);
          this.stateManager.setState(AuthState.AUTHENTICATED);
          this.startActivityTracking();
          console.log('✅ SSR: Auth restored from storage for:', user.email);

          this.eventBus.emit({
            type: 'SESSION_RESTORED',
            payload: { user, token }
          });
        } else {
          console.log('🔍 SSR: No stored auth found, setting unauthenticated');
          this.stateManager.setState(AuthState.UNAUTHENTICATED);
        }

        this.stateManager.setProfileLoaded(true);
        return true;
      } catch (error) {
        console.warn('⚠️ SSR: Storage access failed:', error);
        return false;
      }
    };

    // Try immediate load first
    if (!attemptStorageLoad()) {
      // If immediate load fails, wait for hydration and try again
      const hydrationDelay = this.configService.getSessionConfig().storageInitDelayMs || 100; // Minimal delay
      setTimeout(() => {
        if (!attemptStorageLoad()) {
          // Final fallback
          this.stateManager.setState(AuthState.UNAUTHENTICATED);
          this.stateManager.setProfileLoaded(true);
        }
      }, hydrationDelay);
    }
  }

  private startActivityTracking(): void {
    if (!this.isBrowser || this.isTrackingActivity) {
      return;
    }

    this.isTrackingActivity = true;
    this.lastActivity = Date.now();
    
    const timeoutMinutes = this.configService.getSessionTimeoutMinutes();
    const warningMinutes = this.configService.getSessionWarningMinutes();
    
    console.log(`🔒 Starting inactivity tracking - ${timeoutMinutes}min timeout, ${warningMinutes}min warning`);

    // Start inactivity timers
    this.startInactivityTimers();

    // Set up activity listeners
    this.setupActivityListeners();
  }

  private stopActivityTracking(): void {
    if (!this.isBrowser) {
      return;
    }

    this.isTrackingActivity = false;
    
    this.clearInactivityTimers();
    this.removeActivityListeners();
    console.log('🛑 Activity tracking stopped');
  }

  private startInactivityTimers(): void {
    this.clearInactivityTimers();
    
    const timeoutMinutes = this.configService.getSessionTimeoutMinutes();
    const warningMinutes = this.configService.getSessionWarningMinutes();
    
    // Calculate when to show warning (timeout - warning minutes)
    const warningTime = (timeoutMinutes - warningMinutes) * 60 * 1000;
    const timeoutTime = timeoutMinutes * 60 * 1000;
    
    // Set warning timer
    this.warningTimer = setTimeout(() => {
      console.log(`⚠️ Session timeout warning - showing user warning (${warningMinutes}min before ${timeoutMinutes}min timeout)`);
      this.sessionTimeoutWarningSubject.next(true);
    }, warningTime);
    
    // Set logout timer
    this.sessionTimer = setTimeout(() => {
      console.log(`🔒 Session expired due to inactivity after ${timeoutMinutes} minutes - logging out`);
      this.sessionTimeoutWarningSubject.next(false);
      this.logout().subscribe();
    }, timeoutTime);
  }

  private clearInactivityTimers(): void {
    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }
    
    if (this.sessionTimer) {
      clearTimeout(this.sessionTimer);
      this.sessionTimer = null;
    }
    
    // Clear any existing warning
    this.sessionTimeoutWarningSubject.next(false);
  }

  private setupActivityListeners(): void {
    if (!this.isBrowser) {
      return;
    }

    // Track various user activities
    const activityEvents = [
      'mousedown', 'mousemove', 'keypress', 'scroll', 
      'touchstart', 'click', 'focus', 'blur'
    ];

    activityEvents.forEach(event => {
      document.addEventListener(event, this.onUserActivity.bind(this), true);
    });
  }

  private removeActivityListeners(): void {
    if (!this.isBrowser) {
      return;
    }

    const activityEvents = [
      'mousedown', 'mousemove', 'keypress', 'scroll', 
      'touchstart', 'click', 'focus', 'blur'
    ];

    activityEvents.forEach(event => {
      document.removeEventListener(event, this.onUserActivity.bind(this), true);
    });
  }

  private onUserActivity(): void {
    this.lastActivity = Date.now();
    
    // Reset inactivity timers on user activity
    if (this.stateManager.isAuthenticated()) {
      console.log('👆 User activity detected - resetting inactivity timers');
      this.startInactivityTimers();
    }
  }



  // Public method to track user activity (called from app component)
  trackUserActivity(): void {
    this.onUserActivity();
  }

  // Legacy method for backward compatibility
  resetSessionTimer(): void {
    this.trackUserActivity();
  }

  // Public method to check if session timeout warning should be shown
  get sessionTimeoutWarning$(): Observable<boolean> {
    return this.sessionTimeoutWarningSubject.asObservable();
  }
}