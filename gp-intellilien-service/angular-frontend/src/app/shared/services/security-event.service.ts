import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { SupabaseService } from './supabase.service';

export interface SecurityEvent {
  event_type: string;
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
  additional_data?: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class SecurityEventService {
  private supabase: SupabaseClient | null = null;
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object,
    private supabaseService: SupabaseService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    
    // Use singleton Supabase service
    if (this.isBrowser) {
      this.supabase = this.supabaseService.getClient();
    }
  }

  logEvent(event: SecurityEvent): void {
    // SSR Guard: Only log events in the browser
    if (!this.isBrowser || !this.supabase) {
      return;
    }

    this.supabase.from('security_events').insert([event]).then(({ error }) => {
      if (error) {
        console.error('Error logging security event:', error);
      }
    });
  }
}
