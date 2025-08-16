import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';

// Auth State Machine
export enum AuthState {
  INITIALIZING = 'INITIALIZING',
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  AUTHENTICATED = 'AUTHENTICATED',
  PROFILE_LOADING = 'PROFILE_LOADING',
  PROFILE_LOADED = 'PROFILE_LOADED',
  MFA_REQUIRED = 'MFA_REQUIRED',
  MFA_VERIFYING = 'MFA_VERIFYING',
  ERROR = 'ERROR'
}

// User Interface
export interface User {
  id: string;
  email: string;
  organization_id: string;
  organization_name: string;
  role_id: number;
  role_name: string;
  is_active: boolean;
  is_master_org?: boolean;
  mfa_bypass_enabled?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthStateManagerService {
  private authStateSubject = new BehaviorSubject<AuthState>(AuthState.INITIALIZING);
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private tokenSubject = new BehaviorSubject<string | null>(null);
  private userProfileLoadedSubject = new BehaviorSubject<boolean>(false);

  // Public observables
  public authState$ = this.authStateSubject.asObservable().pipe(distinctUntilChanged());
  public currentUser$ = this.currentUserSubject.asObservable();
  public token$ = this.tokenSubject.asObservable();
  public userProfileLoaded$ = this.userProfileLoadedSubject.asObservable();
  
  // Computed observable for authentication status
  public isAuthenticated$ = combineLatest([
    this.token$,
    this.currentUser$,
    this.userProfileLoaded$
  ]).pipe(
    map(([token, user, profileLoaded]) => !!token && !!user && profileLoaded)
  );

  // State getters
  get currentState(): AuthState {
    return this.authStateSubject.value;
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  get currentToken(): string | null {
    return this.tokenSubject.value;
  }

  get isProfileLoaded(): boolean {
    return this.userProfileLoadedSubject.value;
  }

  // State setters
  setState(state: AuthState): void {
    console.log('🔄 Auth State Change:', this.currentState, '->', state);
    this.authStateSubject.next(state);
  }

  setUser(user: User | null): void {
    console.log('👤 User Change:', user?.email || 'null');
    this.currentUserSubject.next(user);
  }

  setToken(token: string | null): void {
    console.log('🔑 Token Change:', token ? 'TOKEN_SET' : 'TOKEN_CLEARED');
    this.tokenSubject.next(token);
  }

  setProfileLoaded(loaded: boolean): void {
    this.userProfileLoadedSubject.next(loaded);
  }

  // Computed properties
  isAuthenticated(): boolean {
    const hasToken = !!this.currentToken;
    const hasUser = !!this.currentUser;
    const profileLoaded = this.isProfileLoaded;
    const result = hasToken && hasUser && profileLoaded;
    
    // Only log when authentication state changes, not on every check
    if (this._lastAuthResult !== result) {
      console.log('🔍 Authentication state changed:', {
        hasToken,
        hasUser,
        profileLoaded,
        result
      });
      this._lastAuthResult = result;
    }
    
    return result;
  }

  private _lastAuthResult: boolean | undefined;

  // Clear all state
  clearAll(): void {
    this.setState(AuthState.UNAUTHENTICATED);
    this.setUser(null);
    this.setToken(null);
    this.setProfileLoaded(true); // No user, so profile is "loaded"
  }
}