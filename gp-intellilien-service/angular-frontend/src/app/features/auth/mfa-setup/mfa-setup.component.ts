import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { StepsComponent } from '../../../shared/components/steps/steps.component';
import { StepDirective } from '../../../shared/components/steps/step.directive';

@Component({
  selector: 'app-mfa-setup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StepsComponent, StepDirective],
  templateUrl: './mfa-setup.component.html',
  styleUrls: ['./mfa-setup.component.css']
})
export class MfaSetupComponent implements OnInit {
  // Stepper state
  currentStep = 0;
  stepTitles = ['Download App', 'Scan QR Code', 'Verify Setup'];
  
  // MFA data
  qrCodeSvg: SafeHtml | null = null;
  secret: string | null = null;
  factorId: string | null = null;
  
  // Form and UI state
  mfaSetupForm: FormGroup;
  error: string | null = null;
  success: string | null = null;
  loading = false;
  
  // Copy feedback
  secretCopied = false;

  constructor(
    private authService: AuthService,
    private sanitizer: DomSanitizer,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.mfaSetupForm = this.fb.group({
      code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
    });
  }

  ngOnInit(): void {
    // Start MFA enrollment when component initializes
    this.startMfaEnrollment();
  }

  startMfaEnrollment(): void {
    this.loading = true;
    this.error = null;
    
    this.authService.enrollMfa().subscribe({
      next: ({ qr_code_svg, secret, factorId }) => {
        this.qrCodeSvg = this.sanitizer.bypassSecurityTrustHtml(qr_code_svg);
        this.secret = secret;
        this.factorId = factorId;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to start MFA enrollment. Please try again.';
        this.loading = false;
        console.error('MFA enrollment error:', err);
      }
    });
  }

  // Stepper navigation methods
  nextStep(): void {
    if (this.currentStep < this.stepTitles.length - 1) {
      this.currentStep++;
      this.clearMessages();
    }
  }

  prevStep(): void {
    if (this.currentStep > 0) {
      this.currentStep--;
      this.clearMessages();
    }
  }

  clearMessages(): void {
    this.error = null;
    this.success = null;
  }

  copySecret(): void {
    if (this.secret) {
      navigator.clipboard.writeText(this.secret).then(() => {
        this.secretCopied = true;
        console.log('Secret copied to clipboard');
        
        // Reset the copied state after 2 seconds
        setTimeout(() => {
          this.secretCopied = false;
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy secret:', err);
        // Fallback for older browsers
        this.fallbackCopyTextToClipboard(this.secret!);
      });
    }
  }

  private fallbackCopyTextToClipboard(text: string): void {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.position = 'fixed';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      document.execCommand('copy');
      this.secretCopied = true;
      console.log('Secret copied to clipboard (fallback)');
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        this.secretCopied = false;
      }, 2000);
    } catch (err) {
      console.error('Fallback copy failed:', err);
    }
    
    document.body.removeChild(textArea);
  }

  onSubmit(): void {
    if (this.mfaSetupForm.valid) {
      this.loading = true;
      this.error = null;
      this.success = null;
      const { code } = this.mfaSetupForm.value;

      this.authService.completeMfaSetup(this.factorId!, code).subscribe({
        next: () => {
          this.success = 'MFA has been enabled successfully! You can now use your authenticator app to log in.';
          this.loading = false;
          
          // Optionally redirect to a success page or back to settings
          setTimeout(() => {
            // You can redirect to settings or dashboard here
            // this.router.navigate(['/settings']);
          }, 2000);
        },
        error: (err) => {
          this.error = 'Failed to verify MFA code. Please check your authenticator app and try again.';
          this.loading = false;
          console.error('MFA setup error:', err);
        }
      });
    }
  }
}