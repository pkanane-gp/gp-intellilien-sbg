import { Component, AfterViewInit, OnInit, OnDestroy, HostListener, Inject, PLATFORM_ID, ChangeDetectorRef, resource } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';

import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { TopbarComponent } from './shared/components/topbar/topbar.component';
import { LoadingSpinnerComponent } from './shared/components/loading-spinner/loading-spinner.component';
import { AuthService } from './shared/services/auth/auth.service';
import { NavigationAuditService } from './shared/services/navigation-audit.service';


/**
 * 🚨 SSR ONLY App Component
 * 
 * This application runs exclusively in Server-Side Rendering mode.
 * Client-only deployment will fail.
 */
@Component({
  imports: [CommonModule, RouterModule, SidebarComponent, TopbarComponent, LoadingSpinnerComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements AfterViewInit, OnInit, OnDestroy {
  title = 'angular-frontend';
  isAuthenticated = false;
  showSessionTimeoutWarning = false;
  private authSubscription?: Subscription;
  private timeoutWarningSubscription?: Subscription;
  private isBrowser: boolean;

  // ✨ Using Angular Resource API for auth loading state with proper timing
  authResource = resource({
    loader: async () => {
      if (!this.isBrowser) {
        // SSR: Always resolve immediately as unauthenticated
        return { isAuthenticated: false, user: null };
      }

      // Client: Wait for auth initialization to complete
      return new Promise<{ isAuthenticated: boolean; user: unknown | null }>((resolve) => {
        // First check if auth is already loaded
        if (this.authService.isUserProfileLoaded) {
          resolve({
            isAuthenticated: this.authService.isAuthenticated(),
            user: this.authService.getCurrentUser()
          });
          return;
        }

        // Otherwise wait for profile to be loaded
        const subscription = this.authService.userProfileLoaded$.subscribe(loaded => {
          if (loaded) {
            subscription.unsubscribe();
            resolve({
              isAuthenticated: this.authService.isAuthenticated(),
              user: this.authService.getCurrentUser()
            });
          }
        });

        // Timeout fallback to prevent infinite loading
        setTimeout(() => {
          subscription.unsubscribe();
          resolve({
            isAuthenticated: this.authService.isAuthenticated(),
            user: this.authService.getCurrentUser()
          });
        }, 3000);
      });
    }
  });

  constructor(
    private authService: AuthService,
    private navigationAuditService: NavigationAuditService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    // NavigationAuditService is injected to initialize navigation logging
  }

  // Activity tracking is now handled automatically by SessionManagerService
  // No need for manual event listeners in the app component

  ngOnInit(): void {
    // SSR-Only Architecture Warning (client-side only)
    if (this.isBrowser) {
      console.log('🚨 SSR ONLY MODE - Client hydration complete');
    }

    // Subscribe to authentication state changes for reactivity (backup to Resource API)
    this.authSubscription = this.authService.isAuthenticated$.subscribe(
      (isAuth: boolean) => {
        console.log('App Component - isAuthenticated changed:', isAuth);
        this.isAuthenticated = isAuth;

        // ✅ FIX: Reload resource when auth state changes to update UI
        if (this.isBrowser && this.authService.isUserProfileLoaded) {
          this.authResource.reload();
        }

        // Force change detection when auth state changes
        if (this.isBrowser) {
          this.cdr.detectChanges();
        }
      }
    );

    // Debug: Also subscribe to auth state to see what's happening
    this.authService.authState$.subscribe((state: string) => {
      console.log('App Component - Auth state changed:', state);
    });

    this.timeoutWarningSubscription = this.authService.sessionTimeoutWarning$.subscribe(
      (showWarning: boolean) => {
        this.showSessionTimeoutWarning = showWarning;
      }
    );
  }

  ngAfterViewInit(): void {
    // Only initialize UI components in the browser, not during SSR
    if (this.isBrowser) {
      // Initialize UIHub core
      const globalWindow = window as unknown as { UIhub?: { init?: () => void } };
      if (typeof globalWindow.UIhub !== 'undefined' && globalWindow.UIhub.init) {
        globalWindow.UIhub.init();
        console.log('UI Hub Core Initialized');
      } else {
        console.warn('UI Hub Core not found or init method is missing.');
      }

      // Initialize UIcons
      const windowWithUIcons = window as unknown as { initUIcons?: () => void };
      if (typeof windowWithUIcons.initUIcons === 'function') {
        windowWithUIcons.initUIcons();
        console.log('UI Icons Initialized');
      } else {
        console.warn('initUIcons function not found.');
      }
    }
  }

  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
    if (this.timeoutWarningSubscription) {
      this.timeoutWarningSubscription.unsubscribe();
    }
  }

  stayLoggedIn(): void {
    this.authService.resetSessionTimer();
    this.showSessionTimeoutWarning = false;
  }

  logout(): void {
    this.authService.logout();
  }
}
