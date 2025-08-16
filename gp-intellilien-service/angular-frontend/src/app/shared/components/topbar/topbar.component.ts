import { Component, AfterViewInit, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';
import { User } from '../../services/auth/auth-state-manager.service';

declare const initUIcons: () => void; // Declare initUIcons as a global function

@Component({
  selector: 'app-topbar',
  standalone: true, // Assuming standalone
  imports: [CommonModule],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css']
})
export class TopbarComponent implements AfterViewInit, OnInit {
  currentUser: User | null = null;
  private isBrowser: boolean;

  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });
  }

  async logout(): Promise<void> {
    console.log('🚪 Topbar logout clicked');
    
    try {
      // Wait for logout observable to complete
      const result = await this.authService.logout().toPromise();
      console.log('✅ Logout completed:', result);
      
      // Small delay to ensure auth state is fully cleared before navigation
      setTimeout(() => {
        this.router.navigate(['/login']).then(() => {
          console.log('✅ Navigated to login page');
        });
      }, 100);
      
    } catch (error) {
      console.error('❌ Logout error:', error);
      // Even if logout fails, clear state and redirect to login page
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 100);
    }
  }

  ngAfterViewInit(): void {
    // Only initialize UI icons in the browser, not during SSR
    if (this.isBrowser) {
      setTimeout(() => {
        if (typeof initUIcons === 'function') {
          initUIcons();
          console.log('TopbarComponent: initUIcons called after timeout.'); // Added for debugging
        } else {
          console.error('TopbarComponent: initUIcons function not found after timeout.');
        }
      }, 0); // 0ms timeout, defers execution until after current call stack
    }
  }
}
