import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpHeaders } from '@angular/common/http';
import { Observable, of, from } from 'rxjs';
import { switchMap, map, catchError } from 'rxjs/operators';
import { Session } from '@supabase/supabase-js';
import { environment } from '../../../../environments/environment';

// Import all the specialized services
import { AuthStateManagerService, AuthState, User } from './auth-state-manager.service';
import { SessionManagerService, LoginRequest, LoginResponse } from './session-manager.service';
import { ProfileManagerService } from './profile-manager.service';
import { MfaManagerService } from './mfa-manager.service';

// Import other services
import { DeviceInfoService } from '../device-info.service';
import { SecurityEventService } from '../security-event.service';
import { NotificationService } from '../notification.service';
import { AuditLoggingService } from '../audit-logging.service';
import { SupabaseService } from '../supabase.service';
import { AuthEventBusService } from './auth-event-bus.service';

/**
 * 🚨 SSR ONLY Authentication Service
 * 
 * This service is designed exclusively for Server-Side Rendering (SSR).
 * It will NOT work in client-only or SPA mode.
 * 
 * SSR Flow:
 * 1. Server: Always renders unauthenticated state
 * 2. Client: Hydrates and restores auth from localStorage (1000ms delay)
 * 3. Auth: Token-based authentication with Supabase
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;
  private isBrowser: boolean;

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private stateManager: AuthStateManagerService,
    private sessionManager: SessionManagerService,
    private profileManager: ProfileManagerService,
    private mfaManager: MfaManagerService,
    private deviceInfoService: DeviceInfoService,
    private securityEventService: SecurityEventService,
    private notificationService: NotificationService,
    private auditLoggingService: AuditLoggingService,
    private supabaseService: SupabaseService,
    private eventBus: AuthEventBusService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    
    // SSR-first initialization
    if (!AuthService.initialized) {
      console.log('🔧 Initializing SSR auth service');
      AuthService.initialized = true;
      
      if (this.isBrowser) {
        // Client: Delayed initialization after hydration
        AuthService.initPromise = this.performClientInitialization();
      } else {
        // Server: Immediate setup
        this.setupEventListeners();
        this.initializeAuth();
      }
    }
  }

  private async performClientInitialization(): Promise<void> {
    // Immediate initialization for better UX
    const initDelay = environment.session?.storageInitDelayMs || 0;
    if (initDelay > 0) {
      await new Promise(resolve => setTimeout(resolve, initDelay));
    }
    
    this.setupEventListeners();
    this.initializeAuth();
    
    console.log('✅ SSR auth client ready');
  }

  // Public API - Delegates to specialized services
  get authState$() { return this.stateManager.authState$; }
  get currentUser$() { return this.stateManager.currentUser$; }
  get token$() { return this.stateManager.token$; }
  get userProfileLoaded() { return this.stateManager.userProfileLoaded$; }
  
  // Synchronous getter for immediate value access
  get isUserProfileLoaded(): boolean {
    return this.stateManager.isProfileLoaded;
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.sessionManager.login(credentials).pipe(
      switchMap((loginResult) => {
        if (!loginResult.success || !loginResult.session) {
          return of({
            success: false,
            message: loginResult.message || 'Login failed'
          });
        }
        
        // Set the token in state manager immediately after successful login
        // This ensures the token is available for the profile fetch request
        this.stateManager.setToken(loginResult.session.access_token);
        
        // Check if MFA is required before proceeding with profile fetch
        return this.checkMfaRequirementForLogin(loginResult.session).pipe(
          switchMap((mfaResult) => {
            if (mfaResult.mfaRequired) {
              // MFA is required - return response for login component to handle
              return of({
                success: true,
                message: 'MFA verification required',
                session: loginResult.session
              });
            }
            
            // No MFA required or MFA bypassed - proceed with profile fetch
            if (!loginResult.session) {
              return of({
                success: false,
                message: 'Session not available after login'
              });
            }
            
            return this.profileManager.fetchUserProfile(loginResult.session).pipe(
              map((user) => ({
                success: true,
                user,
                session: loginResult.session,
                message: 'Login successful'
              })),
              catchError(profileError => {
                return of({
                  success: false,
                  message: profileError.message || 'Profile fetch failed'
                });
              })
            );
          })
        );
      })
    );
  }

  logout(): Observable<{ success: boolean; message: string }> {
    return this.sessionManager.logout();
  }

  isAuthenticated(): boolean {
    return this.stateManager.isAuthenticated();
  }

  getCurrentUser(): User | null {
    return this.stateManager.currentUser;
  }

  getToken(): string | null {
    const token = this.stateManager.currentToken;
    console.log('🔍 getToken() called, returning:', token ? 'TOKEN_EXISTS' : 'NO_TOKEN');
    return token;
  }

  getAuthHeaders(): HttpHeaders {
    const token = this.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  refreshProfile(): Observable<User> {
    return this.profileManager.refreshProfile();
  }

  // MFA Methods
  verifyMfaCode(code: string): Observable<{ success: boolean; message: string }> {
    return this.mfaManager.verifyMfaCode(code);
  }

  setupMfa(): Observable<{ qr_code_svg: string; secret: string; factorId: string }> {
    return this.mfaManager.setupMfa();
  }

  completeMfaSetup(factorId: string, code: string): Observable<{ success: boolean; message: string }> {
    return this.mfaManager.completeMfaSetup(factorId, code);
  }

  disableMfa(): Observable<{ success: boolean; message: string }> {
    return this.mfaManager.disableMfa();
  }

  // Session Management Methods
  resetSessionTimer(): void {
    this.sessionManager.resetSessionTimer();
  }

  get sessionTimeoutWarning$(): Observable<boolean> {
    return this.sessionManager.sessionTimeoutWarning$;
  }

  get isAuthenticated$(): Observable<boolean> {
    return this.stateManager.isAuthenticated$;
  }

  get userProfileLoaded$(): Observable<boolean> {
    return this.stateManager.userProfileLoaded$;
  }

  // Additional methods needed by components
  waitForAuthReady(): Observable<boolean> {
    return this.stateManager.userProfileLoaded$;
  }

  challengeAndVerifyMfa(code: string): Observable<{ success: boolean; message: string }> {
    return this.mfaManager.verifyMfaCode(code);
  }

  enrollMfa(): Observable<{ qr_code_svg: string; secret: string; factorId: string }> {
    return this.setupMfa();
  }

  unenrollMfa(): Observable<{ success: boolean; message: string }> {
    return this.disableMfa();
  }

  // Placeholder methods for invitation system (to be implemented)
  verifyInvitation(token: string): Observable<{ success: boolean; message: string }> {
    console.warn('verifyInvitation not implemented yet');
    return of({ success: false, message: 'Not implemented' });
  }

  completeInvitation(token: string, password: string): Observable<{ success: boolean; message: string }> {
    console.warn('completeInvitation not implemented yet');
    return of({ success: false, message: 'Not implemented' });
  }

  updateUserPassword(password: string): Observable<{ success: boolean; message: string }> {
    const client = this.supabaseService.getClient();
    if (!client || !this.isBrowser) {
      return of({ success: false, message: 'Not available in server-side rendering' });
    }

    return new Observable(observer => {
      client.auth.updateUser({ password })
        .then(({ error }) => {
          if (error) {
            console.error('Error updating user password:', error);
            observer.next({ 
              success: false, 
              message: error.message || 'Failed to update password' 
            });
          } else {
            console.log('✅ Password updated successfully');
            observer.next({ 
              success: true, 
              message: 'Password updated successfully' 
            });
          }
          observer.complete();
        })
        .catch(err => {
          console.error('Error updating user password:', err);
          observer.next({ 
            success: false, 
            message: 'Failed to update password' 
          });
          observer.complete();
        });
    });
  }

  async getCurrentSession(): Promise<unknown> {
    const client = this.supabaseService.getClient();
    if (!client || !this.isBrowser) {
      return null;
    }
    
    try {
      const { data, error } = await client.auth.getSession();
      if (error) {
        console.error('Error getting current session:', error);
        return null;
      }
      return data.session;
    } catch (error) {
      console.error('Error getting current session:', error);
      return null;
    }
  }

  getBackupCodes(): Observable<string[]> {
    console.warn('getBackupCodes not implemented yet');
    return of([]);
  }

  private checkMfaRequirementForLogin(session: any): Observable<{ mfaRequired: boolean }> {
    const supabase = this.supabaseService.getClient();
    if (!supabase) {
      return of({ mfaRequired: false });
    }

    return from(supabase.auth.mfa.listFactors()).pipe(
      switchMap(({ data: mfaFactors, error }) => {
        if (error) {
          console.error('❌ MFA factors error during login:', error);
          return of({ mfaRequired: false });
        }

        if (mfaFactors.totp.length > 0) {
          // For financial applications, MFA is required by default
          // Admin bypass will be checked after MFA verification or during profile fetch
          console.log('🔐 MFA required for financial application security during login');
          // Store the session for MFA verification
          this.storeMfaSession(session, mfaFactors.totp);
          return of({ mfaRequired: true });
        } else {
          // No MFA factors configured
          console.log('⚠️ No MFA factors configured for user during login');
          return of({ mfaRequired: false });
        }
      }),
      catchError(error => {
        console.error('❌ Error checking MFA requirement during login:', error);
        return of({ mfaRequired: false });
      })
    );
  }

  private storeMfaSession(session: any, totpFactors: unknown[]): void {
    // Store MFA session data for verification
    if (this.isBrowser) {
      const mfaSessionData = {
        access_token: session.access_token,
        user: {
          id: session.user.id,
          email: session.user.email
        },
        factors: totpFactors.map((factor: any) => ({
          id: factor.id,
          type: factor.factor_type
        }))
      };
      sessionStorage.setItem('mfa_session_data', JSON.stringify(mfaSessionData));
    }
  }

  private setupEventListeners(): void {
    // Listen for MFA completion to finish the login process
    this.eventBus.on('MFA_COMPLETED').subscribe(event => {
      if (event.payload && 'session' in event.payload) {
        const payload = event.payload as { session: Session };
        console.log('🎯 MFA completed, finishing login process');
        
        // Fetch user profile and complete authentication
        this.profileManager.fetchUserProfile(payload.session).subscribe({
          next: (user) => {
            // Complete the authentication process
            this.stateManager.setUser(user);
            this.stateManager.setState(AuthState.AUTHENTICATED);
            this.stateManager.setProfileLoaded(true);
            
            // Store auth for session persistence
            this.sessionManager.storeAuth(payload.session.access_token, user);
            
            console.log('✅ Login completed after MFA verification for:', user.email);
          },
          error: (profileError) => {
            console.error('❌ Error fetching profile after MFA completion:', profileError);
            this.stateManager.setState(AuthState.ERROR);
          }
        });
      }
    });
  }

  private initializeAuth(): void {
    if (this.isBrowser) {
      // Load stored auth data
      this.sessionManager.loadStoredAuth();
    } else {
      // On server side, mark as loaded immediately
      this.stateManager.setProfileLoaded(true);
    }
  }
}