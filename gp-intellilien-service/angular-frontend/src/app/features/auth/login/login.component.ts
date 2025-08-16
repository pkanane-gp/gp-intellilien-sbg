import { Component, OnInit, OnDestroy, AfterViewInit, Inject, PLATFORM_ID, ChangeDetectorRef, ViewChild, ElementRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { LoginRequest } from '../../../shared/services/auth/session-manager.service';
import { ExternalScriptsService } from '../../../shared/services/external-scripts.service';
import { environment } from '../../../../environments/environment';

// External libraries are now handled by ExternalScriptsService

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('eyeIcon', { static: false }) eyeIcon!: ElementRef;

  loginForm: FormGroup;
  mfaForm: FormGroup;
  loading = false;
  error: string | null = null;
  success: string | null = null;
  returnUrl = '/dashboard';
  showPassword = false;
  failedLoginAttempts = 0;
  hcaptchaSiteKey = environment.hcaptchaSiteKey;
  hcaptchaWidgetId: string | null = null;
  
  // MFA step management
  currentStep: 'login' | 'mfa' = 'login';
  userEmail = '';
  
  // Slider properties
  currentSlide = 0;
  slides = [
    {
      icon: 'o-computer',
      title: 'Streamline Brokerage Operations',
      description: 'Manage your brokerage operations efficiently with GP Brokerage BackOffice comprehensive platform.'
    },
    {
      icon: 'o-users',
      title: 'Multi-Tenant Organization Management',
      description: 'Organize multiple brokerage firms with role-based access control and secure tenant isolation.'
    },
    {
      icon: 'o-chart-bar',
      title: 'Advanced Reporting & Analytics',
      description: 'Track performance metrics, generate compliance reports, and make data-driven business decisions.'
    }
  ];
  private slideInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private externalScripts: ExternalScriptsService,
  @Inject(PLATFORM_ID) private platformId: object
  ) {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      hcaptcha: ['']
    });

    this.mfaForm = this.formBuilder.group({
      code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
    });
  }

  ngOnInit(): void {
    // Get return URL from route parameters or default to dashboard
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';

    // Redirect if already authenticated
    if (this.authService.isAuthenticated()) {
      console.log('🔄 User already authenticated, redirecting to:', this.returnUrl);
      this.router.navigate([this.returnUrl]);
    }

    // Start auto-slide only in browser
    if (isPlatformBrowser(this.platformId)) {
      this.startSlideShow();
    }
  }

  ngAfterViewInit(): void {
    // Initialize icons after view is rendered (browser only)
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        this.externalScripts.executeInitUIcons();
        console.log('LoginComponent: Icons initialization attempted');
      }, 100);
    }
  }

  ngOnDestroy(): void {
    if (this.slideInterval) {
      clearInterval(this.slideInterval);
    }
    // Safely remove hCaptcha widget (browser only)
    if (isPlatformBrowser(this.platformId) && this.hcaptchaWidgetId) {
      this.externalScripts.executeHCaptcha((hcaptcha) => {
        hcaptcha.remove(this.hcaptchaWidgetId);
      });
    }
  }

  onLogin(): void {
    if (this.loginForm.valid) {
      this.loading = true;
      this.error = null;
      this.success = null;

      const credentials: LoginRequest = this.loginForm.value;

      this.authService.login(credentials).subscribe({
        next: (response) => {
          if (response.success) {
            if (response.message === 'MFA verification required') {
              // Stay on login page but show MFA step
              this.userEmail = credentials.email;
              this.currentStep = 'mfa';
              this.success = 'Please enter your MFA code to complete login';
              this.loading = false;
            } else if (response.user) {
              this.success = `Welcome back, ${response.user.email}!`;
              // Show user info briefly then redirect to intended destination (only in browser)
              if (isPlatformBrowser(this.platformId)) {
                setTimeout(() => {
                  this.router.navigate([this.returnUrl]).then(
                    (success) => {
                      if (!success) {
                        window.location.href = this.returnUrl;
                      }
                    }
                  ).catch(() => {
                    window.location.href = this.returnUrl;
                  });
                }, 1500);
              } else {
                // Immediate redirect during SSR
                this.router.navigate([this.returnUrl]);
              }
            }
          } else {
            this.error = response.message || 'Login failed';
            this.failedLoginAttempts++;
            if (this.failedLoginAttempts >= 2) {
              this.renderCaptcha();
            }
            this.loading = false;
          }
        },
        error: (error) => {
          this.error = error.error?.message || 'Login failed. Please try again.';
          this.failedLoginAttempts++;
          if (this.failedLoginAttempts >= 2) {
            this.renderCaptcha();
          }
          this.loading = false;
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  renderCaptcha(): void {
    // Only render captcha in browser environment
    if (isPlatformBrowser(this.platformId) && !this.hcaptchaWidgetId) {
      // Use setTimeout to ensure DOM is ready
      setTimeout(() => {
        const captchaContainer = document.getElementById('hcaptcha-container');
        if (captchaContainer) {
          this.externalScripts.executeHCaptcha((hcaptcha) => {
            this.hcaptchaWidgetId = hcaptcha.render(captchaContainer, {
              sitekey: this.hcaptchaSiteKey,
              callback: (token: string) => {
                this.loginForm.get('hcaptcha')?.setValue(token);
              }
            });
          });
        }
      }, 0);
    }
  }



  private markFormGroupTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      const control = this.loginForm.get(key);
      control?.markAsTouched();
    });
  }

  onMfaVerify(): void {
    if (this.mfaForm.valid) {
      this.loading = true;
      this.error = null;
      this.success = null;

      const { code } = this.mfaForm.value;

      this.authService.challengeAndVerifyMfa(code).subscribe({
        next: (response) => {
          this.success = `Welcome back, ${this.userEmail}!`;
          this.loading = false;

          // ✅ FIX: Force change detection after MFA success
          this.cdr.detectChanges();

          // Show success message briefly then redirect
          if (isPlatformBrowser(this.platformId)) {
            setTimeout(() => {
              console.log('🎯 MFA verification successful, attempting navigation to:', this.returnUrl);
              console.log('🔍 Auth state before navigation - isAuthenticated:', this.authService.isAuthenticated());
              console.log('🔍 Current user before navigation:', this.authService.getCurrentUser());

              // ✅ FIX: Wait for auth state to be ready after MFA
              this.authService.waitForAuthReady().subscribe(() => {
                console.log('✅ Auth ready after MFA, proceeding with navigation');
                
                // Use Angular zone to ensure navigation happens in the right context
                setTimeout(() => {
                  this.router.navigate([this.returnUrl]).then(
                    (success) => {
                      console.log('✅ Navigation result:', success);
                      if (!success) {
                        console.log('❌ Navigation failed, trying alternative route');
                        // Try navigating to dashboard as fallback instead of page refresh
                        this.router.navigate(['/dashboard']);
                      }
                    }
                  ).catch(error => {
                    console.error('❌ Navigation error:', error);
                    // Navigate to dashboard as fallback instead of page refresh
                    this.router.navigate(['/dashboard']);
                  });
                }, 100);
              });
            }, 1500);
          } else {
            this.router.navigateByUrl(this.returnUrl);
          }
        },
        error: (error) => {
          console.error('MFA verification error:', error);
          this.error = 'Invalid MFA code. Please try again.';
          this.loading = false;
          // Clear the MFA form for retry
          this.mfaForm.get('code')?.setValue('');
        }
      });
    } else {
      this.mfaForm.get('code')?.markAsTouched();
    }
  }

  goBackToLogin(): void {
    this.currentStep = 'login';
    this.error = null;
    this.success = null;
    this.mfaForm.reset();
  }

  clearMessages(): void {
    this.error = null;
    this.success = null;
  }

  // Helper methods for template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.loginForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
      if (field.errors['minlength']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be at least ${field.errors['minlength'].requiredLength} characters`;
      }
    }
    return '';
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;

    // Force change detection first
    this.cdr.detectChanges();

    // Force reinitialize icons after DOM update
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        // Directly update the icon element
        if (this.eyeIcon && this.eyeIcon.nativeElement) {
          const iconElement = this.eyeIcon.nativeElement;
          const newIconName = this.showPassword ? 'o-eye-slash' : 'o-eye';
          iconElement.textContent = newIconName;
        }

        // Reinitialize icons to ensure proper rendering
        this.externalScripts.executeInitUIcons();
      }, 100);
    }
  }

  // Slider methods
  startSlideShow(): void {
    // Only start slideshow in browser, not during SSR
    if (isPlatformBrowser(this.platformId)) {
      this.slideInterval = setInterval(() => {
        this.nextSlide();
      }, 4000); // Change slide every 4 seconds
    }
  }

  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % this.slides.length;
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
    // Restart the auto-slide timer (only in browser)
    if (isPlatformBrowser(this.platformId) && this.slideInterval) {
      clearInterval(this.slideInterval);
      this.startSlideShow();
    }
  }
}