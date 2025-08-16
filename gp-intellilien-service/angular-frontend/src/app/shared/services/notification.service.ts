import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private supabase: SupabaseClient | null = null;
  private isBrowser: boolean;

  constructor(
    @Inject(PLATFORM_ID) platformId: Object,
    private supabaseService: SupabaseService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    
    // Use singleton Supabase service
    if (this.isBrowser) {
      this.supabase = this.supabaseService.getClient();
    }
  }

  sendEmail(to: string, subject: string, body: string): Promise<unknown> {
    // SSR Guard: Return rejected promise during server-side rendering
    if (!this.isBrowser || !this.supabase) {
      return Promise.reject(new Error('Email service not available during SSR'));
    }

    return this.supabase.functions.invoke('send-email', {
      body: { to, subject, body }
    });
  }
}
