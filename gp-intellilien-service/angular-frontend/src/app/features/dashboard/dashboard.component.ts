import { Component, OnInit, AfterViewInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../shared/services/auth/auth.service';

declare const initUIcons: any;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, AfterViewInit {
  user: any = null;
  currentTime = new Date();

  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    // Only run browser-specific code in the browser
    if (isPlatformBrowser(this.platformId)) {
      // Update time every second
      setInterval(() => {
        this.currentTime = new Date();
      }, 1000);

      // Get current user - getCurrentUser() returns User | null directly
      this.user = this.authService.getCurrentUser();

      // Also subscribe to user changes
      this.authService.currentUser$.subscribe({
        next: (user) => {
          this.user = user;
        }
      });
    }
  }

  ngAfterViewInit(): void {
    // Initialize icons after view is rendered
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        if (typeof initUIcons === 'function') {
          initUIcons();
        }
      }, 100);
    }
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }


}
