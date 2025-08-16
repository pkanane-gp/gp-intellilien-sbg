import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, from, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { Session } from '@supabase/supabase-js';
import { SupabaseService } from '../supabase.service';
import { AuthEventBusService } from './auth-event-bus.service';
import { AuthStateManagerService, AuthState } from './auth-state-manager.service';

// MFA Types
interface MfaSession {
    access_token: string;
    user: {
        id: string;
        email?: string;
    };
    factors?: Array<{
        id: string;
        type: string;
    }>;
}

@Injectable({
    providedIn: 'root'
})
export class MfaManagerService {
    private isBrowser: boolean;
    private mfaSession: MfaSession | null = null;
    private mfaTimeout: NodeJS.Timeout | null = null;

    constructor(
        @Inject(PLATFORM_ID) platformId: object,
        private supabaseService: SupabaseService,
        private eventBus: AuthEventBusService,
        private stateManager: AuthStateManagerService
    ) {
        this.isBrowser = isPlatformBrowser(platformId);
        this.setupEventListeners();
    }

    private setupEventListeners(): void {
        // Listen for successful login to check MFA requirements
        this.eventBus.on('LOGIN_SUCCESS').subscribe(event => {
            if (event.payload && 'session' in event.payload) {
                const payload = event.payload as { session: Session };
                this.checkMfaRequirement(payload.session);
            }
        });

        // Listen for session restored from localStorage to check MFA requirements
        this.eventBus.on('SESSION_RESTORED').subscribe(event => {
            if (event.payload && 'token' in event.payload) {
                const payload = event.payload as { user: { id: string; email: string; [key: string]: unknown }; token: string };
                // Create a mock session object for MFA checking
                const mockSession: Session = {
                    access_token: payload.token,
                    refresh_token: '',
                    expires_in: 3600,
                    expires_at: Date.now() + 3600000,
                    token_type: 'bearer',
                    user: {
                        id: payload.user.id,
                        email: payload.user.email,
                        aud: 'authenticated',
                        role: 'authenticated',
                        created_at: '',
                        updated_at: '',
                        app_metadata: {},
                        user_metadata: {}
                    }
                };
                console.log('🔍 Checking MFA requirement for restored session:', payload.user.email);
                this.checkMfaRequirement(mockSession);
            }
        });

        // Listen for MFA required - but don't clear stored auth for login flow
        this.eventBus.on('MFA_REQUIRED').subscribe(() => {
            console.log('🔐 MFA required - login component will handle MFA step');
            // Don't clear stored auth here - let the login component handle the flow
        });

        // Listen for MFA completion
        this.eventBus.on('MFA_COMPLETED').subscribe(event => {
            if (event.payload && 'session' in event.payload) {
                const payload = event.payload as { session: Session };
                this.handleMfaCompleted(payload.session);
            }
        });

        // Listen for logout to clear MFA state
        this.eventBus.on('LOGOUT').subscribe(() => {
            this.clearMfaState();
        });
    }

    private async checkMfaRequirement(session: Session): Promise<void> {
        const supabase = this.supabaseService.getClient();
        if (!supabase) return;

        try {
            const { data: mfaFactors, error: mfaError } = await supabase.auth.mfa.listFactors();

            if (mfaError) {
                console.error('❌ MFA factors error:', mfaError);
                this.stateManager.setState(AuthState.ERROR);
                return;
            }

            if (mfaFactors.totp.length > 0) {
                // Check if user has admin-granted MFA bypass permission
                const currentUser = this.stateManager.currentUser;
                const hasMfaBypass = currentUser?.mfa_bypass_enabled === true;

                if (hasMfaBypass) {
                    console.log('⚠️ MFA bypass enabled for user:', currentUser.email);
                    // Admin has granted MFA bypass for this user
                    this.stateManager.setState(AuthState.AUTHENTICATED);
                    this.eventBus.emit({
                        type: 'SESSION_CHANGED',
                        payload: { session, event: 'SIGNED_IN' }
                    });
                    return;
                }

                // MFA is enabled and required - require verification every login
                console.log('🔐 MFA required for financial application security');
                this.mfaSession = {
                    access_token: session.access_token,
                    user: {
                        id: session.user.id,
                        email: session.user.email
                    },
                    factors: mfaFactors.totp.map(factor => ({
                        id: factor.id,
                        type: factor.factor_type
                    }))
                };
                this.stateManager.setState(AuthState.MFA_REQUIRED);

                // Set timeout for MFA session (5 minutes)
                if (this.isBrowser) {
                    this.mfaTimeout = setTimeout(() => {
                        console.log('⏰ MFA session expired');
                        this.clearMfaState();
                    }, 5 * 60 * 1000);
                }

                this.eventBus.emit({
                    type: 'MFA_REQUIRED',
                    payload: { session }
                });
            } else {
                // No MFA factors configured - this should be rare in financial apps
                console.log('⚠️ No MFA factors configured for user');
                this.stateManager.setState(AuthState.AUTHENTICATED);
                this.eventBus.emit({
                    type: 'SESSION_CHANGED',
                    payload: { session, event: 'SIGNED_IN' }
                });
            }
        } catch (error) {
            console.error('❌ Error checking MFA requirement:', error);
            this.stateManager.setState(AuthState.ERROR);
        }
    }

    private handleMfaCompleted(session: Session): void {
        console.log('✅ MFA verification completed for financial application');
        this.stateManager.setState(AuthState.AUTHENTICATED);
        this.clearMfaState();

        this.eventBus.emit({
            type: 'SESSION_CHANGED',
            payload: { session, event: 'MFA_CHALLENGE_VERIFIED' }
        });
    }

    verifyMfaCode(code: string): Observable<{ success: boolean; message: string }> {
        const supabase = this.supabaseService.getClient();
        if (!supabase) {
            return of({
                success: false,
                message: 'Supabase client not available'
            });
        }

        // Get MFA session data from sessionStorage (stored during login)
        let mfaSessionData = null;
        if (this.isBrowser) {
            const storedData = sessionStorage.getItem('mfa_session_data');
            if (storedData) {
                try {
                    mfaSessionData = JSON.parse(storedData);
                } catch (error) {
                    console.error('❌ Error parsing MFA session data:', error);
                }
            }
        }

        // Fallback to instance mfaSession if no stored data
        const sessionToUse = mfaSessionData || this.mfaSession;
        
        if (!sessionToUse) {
            return of({
                success: false,
                message: 'MFA session not available'
            });
        }

        this.stateManager.setState(AuthState.MFA_VERIFYING);

        const firstFactor = sessionToUse.factors?.[0];
        if (!firstFactor) {
            return of({
                success: false,
                message: 'No MFA factors available'
            });
        }

        return from(supabase.auth.mfa.challengeAndVerify({
            factorId: firstFactor.id,
            code: code
        })).pipe(
            switchMap(({ data, error }) => {
                if (error) {
                    console.error('❌ MFA verification error:', error);
                    this.stateManager.setState(AuthState.MFA_REQUIRED);
                    return of({
                        success: false,
                        message: error.message || 'MFA verification failed'
                    });
                }

                console.log('✅ MFA verification successful');
                
                // MFA verification successful - get the current session
                return from(supabase.auth.getSession()).pipe(
                    map(({ data: sessionData, error: sessionError }) => {
                        if (sessionError || !sessionData.session) {
                            console.error('❌ Error getting session after MFA:', sessionError);
                            return {
                                success: false,
                                message: 'Failed to get session after MFA verification'
                            };
                        }

                        // Clear MFA session data
                        if (this.isBrowser) {
                            sessionStorage.removeItem('mfa_session_data');
                        }
                        
                        // Emit event for profile fetch and auth completion
                        this.eventBus.emit({
                            type: 'MFA_COMPLETED',
                            payload: { session: sessionData.session }
                        });
                        
                        return {
                            success: true,
                            message: 'MFA verification successful'
                        };
                    })
                );
            }),
            catchError(error => {
                console.error('❌ MFA verification error:', error);
                this.stateManager.setState(AuthState.MFA_REQUIRED);
                return of({
                    success: false,
                    message: error.message || 'MFA verification failed'
                });
            })
        );
    }

    setupMfa(): Observable<{ qr_code_svg: string; secret: string; factorId: string }> {
        const supabase = this.supabaseService.getClient();
        if (!supabase) {
            throw new Error('Supabase client not available');
        }

        return from(supabase.auth.mfa.enroll({
            factorType: 'totp'
        })).pipe(
            map(({ data, error }) => {
                if (error || !data) {
                    throw new Error(error?.message || 'Failed to setup MFA');
                }

                return {
                    qr_code_svg: data.totp.qr_code,
                    secret: data.totp.secret,
                    factorId: data.id
                };
            })
        );
    }

    completeMfaSetup(factorId: string, code: string): Observable<{ success: boolean; message: string }> {
        const supabase = this.supabaseService.getClient();
        if (!supabase) {
            return of({
                success: false,
                message: 'Supabase client not available'
            });
        }

        return from(supabase.auth.mfa.challengeAndVerify({
            factorId: factorId,
            code: code
        })).pipe(
            map(({ error }) => {
                if (error) {
                    return {
                        success: false,
                        message: error.message || 'MFA setup failed'
                    };
                }

                return {
                    success: true,
                    message: 'MFA setup completed successfully'
                };
            })
        );
    }

    disableMfa(): Observable<{ success: boolean; message: string }> {
        const supabase = this.supabaseService.getClient();
        if (!supabase) {
            return of({
                success: false,
                message: 'Supabase client not available'
            });
        }

        return from(supabase.auth.mfa.listFactors()).pipe(
            switchMap(({ data: factors, error }) => {
                if (error || !factors.totp.length) {
                    return of({
                        success: false,
                        message: 'No MFA factors found'
                    });
                }

                return from(supabase.auth.mfa.unenroll({
                    factorId: factors.totp[0].id
                })).pipe(
                    map(({ error: unenrollError }) => {
                        if (unenrollError) {
                            return {
                                success: false,
                                message: unenrollError.message || 'Failed to disable MFA'
                            };
                        }

                        return {
                            success: true,
                            message: 'MFA disabled successfully'
                        };
                    })
                );
            })
        );
    }

    private clearMfaState(): void {
        console.log('🧹 Clearing MFA state');
        this.mfaSession = null;

        if (this.mfaTimeout) {
            clearTimeout(this.mfaTimeout);
            this.mfaTimeout = null;
        }

        if (this.isBrowser) {
            sessionStorage.removeItem('mfa_session_data');
            localStorage.removeItem('mfa_user');
        }
    }

    get hasMfaSession(): boolean {
        return !!this.mfaSession;
    }
}