import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError, retry } from 'rxjs/operators';
import { Session } from '@supabase/supabase-js';
import { environment } from '../../../../environments/environment';
import { AuthStateManagerService, User, AuthState } from './auth-state-manager.service';
import { SessionManagerService } from './session-manager.service';

@Injectable({
  providedIn: 'root'
})
export class ProfileManagerService {
  private readonly apiUrl = `${environment.supabaseUrl}/functions/v1/api`;


  constructor(
    private http: HttpClient,
    private stateManager: AuthStateManagerService,
    private sessionManager: SessionManagerService
  ) {}

  public fetchUserProfile(session: Session): Observable<User> {
    console.log('🔍 Fetching user profile');
    this.stateManager.setState(AuthState.PROFILE_LOADING);

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json'
    });

    const userId = session.user.id;
    const profileUrl = `${this.apiUrl}/users/${userId}/profile`;

  return this.http.get<{success: boolean, profile: unknown}>(profileUrl, { headers }).pipe(
      retry(2),
      map(response => {
        const profile = response.profile as {
          user_id: string;
          organization_id: string;
          organization_name: string;
          role_id: number;
          role_name: string;
          is_active: boolean;
          is_master_org: boolean;
        };
        if (!response.success || !profile || !profile.is_active) {
          throw new Error('User profile not found or user is inactive.');
        }
        const userProfile: User = {
          id: profile.user_id,
          email: session.user.email || '',
          organization_id: profile.organization_id,
          organization_name: profile.organization_name,
          role_id: profile.role_id,
          role_name: profile.role_name,
          is_active: profile.is_active,
          is_master_org: profile.is_master_org
        };
        // Store auth data
        this.sessionManager.storeAuth(session.access_token, userProfile);
        this.stateManager.setState(AuthState.PROFILE_LOADED);
        return userProfile;
      }),
      catchError(error => {
        console.error('❌ Profile fetch error:', error);
        this.stateManager.setState(AuthState.ERROR);
        this.stateManager.setProfileLoaded(true);
        return throwError(() => error);
      })
    );
  }

  refreshProfile(): Observable<User> {
    const token = this.stateManager.currentToken;
    if (!token) {
      throw new Error('No authentication token available');
    }

    const user = this.stateManager.currentUser;
    if (!user) {
      throw new Error('No current user available');
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    const profileUrl = `${this.apiUrl}/users/${user.id}/profile`;

  return this.http.get<{success: boolean, profile: unknown}>(profileUrl, { headers }).pipe(
      map(response => {
        const profile = response.profile as {
          user_id: string;
          organization_id: string;
          organization_name: string;
          role_id: number;
          role_name: string;
          is_active: boolean;
          is_master_org: boolean;
        };
        if (!response.success || !profile) {
          throw new Error('Failed to refresh profile');
        }
        const updatedUser: User = {
          id: profile.user_id,
          email: user.email,
          organization_id: profile.organization_id,
          organization_name: profile.organization_name,
          role_id: profile.role_id,
          role_name: profile.role_name,
          is_active: profile.is_active,
          is_master_org: profile.is_master_org
        };
        this.stateManager.setUser(updatedUser);
        return updatedUser;
      })
    );
  }
}