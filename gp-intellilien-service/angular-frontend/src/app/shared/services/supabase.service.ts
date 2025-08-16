import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/**
 * 🚨 SSR ONLY Supabase Service
 * 
 * This service creates Supabase clients exclusively for SSR environments.
 * Server-side: Returns null (no client needed)
 * Client-side: Creates client after hydration completes
 */
@Injectable({
    providedIn: 'root'
})
export class SupabaseService {
    private static instance: SupabaseClient | null = null;
    private static creating = false;
    private static createPromise: Promise<SupabaseClient> | null = null;
    private isBrowser: boolean;

    constructor(@Inject(PLATFORM_ID) platformId: object) {
        this.isBrowser = isPlatformBrowser(platformId);
    }

    getClient(): SupabaseClient | null {
        // SSR-first: Server returns null, client creates instance after hydration
        if (!this.isBrowser) {
            return null; // Server-side: no client needed
        }

        // Return existing instance if available
        if (SupabaseService.instance) {
            return SupabaseService.instance;
        }

        // Prevent concurrent creation during hydration
        if (SupabaseService.creating) {
            return null; // Will retry on next call
        }

        // Create SSR-compatible client with delayed storage access
        SupabaseService.creating = true;
        console.log('🔧 Creating SSR Supabase client');
        
        try {
            SupabaseService.instance = createClient(
                environment.supabaseUrl,
                environment.supabaseAnonKey,
                {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: false, // SSR-safe: no URL detection
                        storage: window.localStorage, // Client-only after hydration
                        storageKey: 'sb-gp-brokerage-auth-token',
                        flowType: 'pkce'
                    },
                    global: {
                        headers: {
                            'X-Client-Info': 'gp-brokerage-ssr'
                        }
                    }
                }
            );
            console.log('✅ SSR Supabase client ready');
        } catch (error) {
            console.error('❌ SSR Supabase client creation failed:', error);
            SupabaseService.instance = null;
        } finally {
            SupabaseService.creating = false;
        }

        return SupabaseService.instance;
    }

    // Helper method to check if we're in browser context
    isBrowserContext(): boolean {
        return this.isBrowser;
    }
}