import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Observable } from 'rxjs';
import { map, filter, take } from 'rxjs/operators';
import { AuthService } from '../services/auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class LoginGuard implements CanActivate {
  private isBrowser: boolean;

  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    console.log('🔓 LoginGuard: Checking if user should access login page');
    
    // SSR Strategy: Always allow login page during server-side rendering
    // This ensures consistent SSR behavior
    if (!this.isBrowser) {
      console.log('🔓 LoginGuard: SSR - Allowing access to login page');
      return true;
    }

    // Client-side: Check if auth is already loaded to avoid unnecessary waiting
    if (this.authService.isUserProfileLoaded) {
      if (this.authService.isAuthenticated()) {
        const user = this.authService.getCurrentUser();
        const urlParams = new URLSearchParams(window.location.search);
        const returnUrl = urlParams.get('returnUrl') || '/dashboard';
        console.log('✅ LoginGuard: User already authenticated (immediate), redirecting to:', returnUrl, user?.email);
        this.router.navigate([returnUrl]);
        return false;
      } else {
        console.log('✅ LoginGuard: User not authenticated (immediate), allowing access to login');
        return true;
      }
    }

    // If auth is not loaded yet, wait for it
    console.log('🔄 LoginGuard: Client - Waiting for auth profile to be ready...');
    return this.authService.userProfileLoaded$.pipe(
      filter(loaded => loaded === true), // Wait until profile is loaded
      take(1), // Take only the first loaded state
      map(() => {
        if (this.authService.isAuthenticated()) {
          const user = this.authService.getCurrentUser();
          const urlParams = new URLSearchParams(window.location.search);
          const returnUrl = urlParams.get('returnUrl') || '/dashboard';
          console.log('✅ LoginGuard: User already authenticated, redirecting to:', returnUrl, user?.email);
          this.router.navigate([returnUrl]);
          return false;
        }

        // User is not authenticated, allow access to login page
        console.log('✅ LoginGuard: User not authenticated, allowing access to login');
        return true;
      })
    );
  }
}
