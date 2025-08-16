import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MfaManagerService } from '../../../shared/services/auth/mfa-manager.service';
import { AuthStateManagerService, AuthState } from '../../../shared/services/auth/auth-state-manager.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-mfa-verify',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './mfa-verify.component.html',
  styleUrls: ['./mfa-verify.component.css']
})
export class MfaVerifyComponent implements OnInit, OnDestroy {
  mfaVerifyForm: FormGroup;
  error: string | null = null;
  loading = false;
  retryCount = 0;
  maxRetries = environment.mfa.maxRetries;
  codeLength = environment.mfa.codeLength;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private mfaManager: MfaManagerService,
    private stateManager: AuthStateManagerService,
    private router: Router
  ) {
    // Use environment-based MFA configuration instead of hardcoded values
    const codeLength = environment.mfa.codeLength;
    this.mfaVerifyForm = this.fb.group({
      code: ['', [
        Validators.required,
        Validators.minLength(codeLength),
        Validators.maxLength(codeLength),
        Validators.pattern(/^\d+$/) // Only digits allowed
      ]]
    });
  }

  ngOnInit(): void {
    // Check if we have an active MFA session
    if (!this.mfaManager.hasMfaSession) {
      this.router.navigate(['/login']);
      return;
    }

    // Listen for auth state changes
    this.stateManager.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(state => {
        if (state === AuthState.AUTHENTICATED) {
          this.router.navigate(['/dashboard']);
        } else if (state === AuthState.ERROR) {
          this.error = 'Authentication failed. Please try again.';
          this.loading = false;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSubmit(): void {
    if (this.mfaVerifyForm.valid) {
      this.loading = true;
      this.error = null;
      const { code } = this.mfaVerifyForm.value;

      this.mfaManager.verifyMfaCode(code)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (result) => {
            if (result.success) {
              // MFA verification successful - reset retry count
              this.retryCount = 0;
              console.log('✅ MFA verification successful');
              // The auth state will be updated automatically through the event bus system
            } else {
              this.handleVerificationFailure(result.message || 'Invalid MFA code. Please try again.');
            }
          },
          error: (error: unknown) => {
            const errorMessage = error instanceof Error ? error.message : 'Invalid MFA code. Please try again.';
            this.handleVerificationFailure(errorMessage);
            console.error('❌ MFA verification error:', error);
          }
        });
    }
  }

  private handleVerificationFailure(message: string): void {
    this.retryCount++;
    this.loading = false;

    if (this.retryCount >= this.maxRetries) {
      this.error = `Maximum attempts exceeded (${this.maxRetries}). Please try logging in again.`;
      // Redirect back to login after max retries
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 3000);
    } else {
      const remainingAttempts = this.maxRetries - this.retryCount;
      this.error = `${message} (${remainingAttempts} attempt${remainingAttempts !== 1 ? 's' : ''} remaining)`;
      // Clear the form for next attempt
      this.mfaVerifyForm.patchValue({ code: '' });
    }
  }

  get remainingAttempts(): number {
    return Math.max(0, this.maxRetries - this.retryCount);
  }

  get isMaxAttemptsReached(): boolean {
    return this.retryCount >= this.maxRetries;
  }
}
