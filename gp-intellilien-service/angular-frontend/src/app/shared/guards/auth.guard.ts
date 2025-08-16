import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Observable } from 'rxjs';
import { map, filter, take } from 'rxjs/operators';
import { AuthService } from '../services/auth/auth.service';
import { AuthStateManagerService, AuthState } from '../services/auth/auth-state-manager.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  private isBrowser: boolean;

  constructor(
    private authService: AuthService,
    private authStateManager: AuthStateManagerService,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | boolean {

    console.log('🔒 AuthGuard: Checking authentication for route:', state.url);

    // SSR Strategy: Always redirect to login during server-side rendering
    // This ensures the server renders the login page, preventing FOAC
    if (!this.isBrowser) {
      console.log('🔒 AuthGuard: SSR - Redirecting to login (client will handle auth check)');
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: state.url }
      });
      return false;
    }

    // Client-side: Check if auth is already loaded to avoid unnecessary waiting
    if (this.authService.isUserProfileLoaded) {
      if (this.authService.isAuthenticated()) {
        const user = this.authService.getCurrentUser();
        console.log('✅ AuthGuard: User is authenticated (immediate), allowing access:', user?.email);
        return true;
      } else {
        console.log('❌ AuthGuard: User not authenticated (immediate), redirecting to login');
        this.router.navigate(['/login'], {
          queryParams: { returnUrl: state.url }
        });
        return false;
      }
    }

    // If auth is not loaded yet, wait for it
    console.log('🔄 AuthGuard: Client - Waiting for auth profile to be ready...');
    return this.authService.userProfileLoaded$.pipe(
      filter(loaded => loaded === true), // Wait until profile is loaded
      take(1), // Take only the first loaded state
      map(() => {
        if (this.authService.isAuthenticated()) {
          const user = this.authService.getCurrentUser();
          console.log('✅ AuthGuard: User is authenticated, allowing access:', user?.email);
          return true;
        } else {
          console.log('❌ AuthGuard: User not authenticated, redirecting to login');
          this.router.navigate(['/login'], {
            queryParams: { returnUrl: state.url }
          });
          return false;
        }
      })
    );
  }


}
