import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { filter, share } from 'rxjs/operators';

// Auth Event Types
export type AuthEventType = 
  | 'SESSION_CHANGED' 
  | 'SESSION_RESTORED'
  | 'PROFILE_FETCH_REQUESTED' 
  | 'PROFILE_LOADED' 
  | 'PROFILE_ERROR'
  | 'MFA_REQUIRED' 
  | 'MFA_COMPLETED' 
  | 'CLEAR_STORED_AUTH_FOR_MFA'
  | 'LOGOUT' 
  | 'LOGIN_STARTED' 
  | 'LOGIN_FAILED' 
  | 'LOGIN_SUCCESS';

// Auth Event Payloads
export interface SessionChangedPayload {
  session: import('@supabase/supabase-js').Session;
  event: string;
}

export interface ProfileLoadedPayload {
  user: import('./auth-state-manager.service').User;
  session: import('@supabase/supabase-js').Session;
}

export interface LoginPayload {
  email?: string;
  session?: import('@supabase/supabase-js').Session;
  error?: string;
}

export interface AuthEvent {
  type: AuthEventType;
  payload?: SessionChangedPayload | ProfileLoadedPayload | LoginPayload | Record<string, unknown>;
  timestamp?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthEventBusService {
  private eventSubject = new Subject<AuthEvent>();
  public events$ = this.eventSubject.asObservable().pipe(share());

  emit(event: AuthEvent): void {
    const eventWithTimestamp = {
      ...event,
      timestamp: Date.now()
    };
    console.log('🎯 Auth Event:', eventWithTimestamp.type, eventWithTimestamp);
    this.eventSubject.next(eventWithTimestamp);
  }

  on(eventType: AuthEventType): Observable<AuthEvent> {
    return this.events$.pipe(
      filter(event => event.type === eventType)
    );
  }

  onAny(eventTypes: AuthEventType[]): Observable<AuthEvent> {
    return this.events$.pipe(
      filter(event => eventTypes.includes(event.type))
    );
  }
}