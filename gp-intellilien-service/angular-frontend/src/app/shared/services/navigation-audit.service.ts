import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { isPlatformBrowser } from '@angular/common';
import { AuditLoggingService } from './audit-logging.service';

@Injectable({
  providedIn: 'root'
})
export class NavigationAuditService {
  private isBrowser: boolean;

  constructor(
    private router: Router,
    private auditLoggingService: AuditLoggingService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.initializeNavigationLogging();
  }

  private initializeNavigationLogging(): void {
    // Listen to navigation end events
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      // Only log navigation for authenticated users
      this.logNavigation(event.url);
    });
  }

  private logNavigation(url: string): void {
    // Only log if user is authenticated (check localStorage)
    if (!this.isUserAuthenticated()) {
      return;
    }

    // Extract meaningful route name from URL
    const routeName = this.extractRouteName(url);

    // Log navigation event
    this.auditLoggingService.logNavigationEvent(routeName, {
      full_url: url,
      route_name: routeName,
      navigation_type: 'route_change'
    }).subscribe();
  }

  private extractRouteName(url: string): string {
    // Remove query parameters and fragments
    const cleanUrl = url.split('?')[0].split('#')[0];
    
    // Extract the main route
    const segments = cleanUrl.split('/').filter(segment => segment.length > 0);
    
    if (segments.length === 0) {
      return 'dashboard';
    }
    
    // Return the first meaningful segment
    return segments[0];
  }

  /**
   * Check if user is authenticated by checking localStorage
   */
  private isUserAuthenticated(): boolean {
    if (!this.isBrowser) {
      return false;
    }

    try {
      const authData = localStorage.getItem('supabase.auth.token');
      return !!authData;
    } catch {
      return false;
    }
  }

  /**
   * Manually log a navigation event (for programmatic navigation)
   */
  logManualNavigation(route: string, details?: any): void {
    if (this.isUserAuthenticated()) {
      this.auditLoggingService.logNavigationEvent(route, {
        ...details,
        navigation_type: 'programmatic'
      }).subscribe();
    }
  }
}
