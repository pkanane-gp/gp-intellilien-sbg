import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-mfa-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mfa-test-container">
      <h2>🧪 MFA TOTP Test</h2>
      
      <div class="test-section">
        <h3>Step 1: Enroll MFA</h3>
        <button (click)="testEnrollMfa()" [disabled]="loading" class="btn btn-primary">
          {{ loading ? 'Enrolling...' : 'Start MFA Enrollment' }}
        </button>
        
        <div *ngIf="qrCode" class="qr-result">
          <h4>✅ QR Code Generated:</h4>
          <div [innerHTML]="qrCode"></div>
          <p><strong>Secret:</strong> {{ secret }}</p>
        </div>
      </div>

      <div class="test-section" *ngIf="secret">
        <h3>Step 2: Test Verification</h3>
        <input 
          type="text" 
          [(ngModel)]="testCode" 
          placeholder="Enter 6-digit code"
          maxlength="6"
          class="form-control"
        />
        <button (click)="testVerifyMfa()" [disabled]="!testCode || testCode.length !== 6" class="btn btn-success">
          Verify Code
        </button>
      </div>

      <div *ngIf="result" class="result" [ngClass]="{'success': result.success, 'error': !result.success}">
        <h4>{{ result.success ? '✅ Success' : '❌ Error' }}</h4>
        <p>{{ result.message }}</p>
        <pre *ngIf="result.details">{{ result.details | json }}</pre>
      </div>
    </div>
  `,
  styles: [`
    .mfa-test-container {
      max-width: 600px;
      margin: 2rem auto;
      padding: 2rem;
      background: #f8f9fa;
      border-radius: 8px;
    }
    
    .test-section {
      margin: 2rem 0;
      padding: 1rem;
      background: white;
      border-radius: 6px;
      border: 1px solid #dee2e6;
    }
    
    .qr-result {
      margin-top: 1rem;
      text-align: center;
    }
    
    .result {
      padding: 1rem;
      border-radius: 6px;
      margin-top: 1rem;
    }
    
    .result.success {
      background: #d4edda;
      border: 1px solid #c3e6cb;
      color: #155724;
    }
    
    .result.error {
      background: #f8d7da;
      border: 1px solid #f5c6cb;
      color: #721c24;
    }
    
    .btn {
      padding: 0.5rem 1rem;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      margin: 0.5rem;
    }
    
    .btn-primary {
      background: #007bff;
      color: white;
    }
    
    .btn-success {
      background: #28a745;
      color: white;
    }
    
    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .form-control {
      padding: 0.5rem;
      border: 1px solid #ced4da;
      border-radius: 4px;
      margin: 0.5rem;
      font-family: monospace;
      font-size: 1.2rem;
      text-align: center;
      letter-spacing: 0.2rem;
    }
  `]
})
export class MfaTestComponent {
  loading = false;
  qrCode: SafeHtml | null = null;
  secret: string | null = null;
  factorId: string | null = null;
  testCode = '';
  result: { success: boolean; message: string; details?: unknown } | null = null;

  constructor(
    private authService: AuthService,
    private sanitizer: DomSanitizer
  ) {}

  testEnrollMfa(): void {
    this.loading = true;
    this.result = null;

    this.authService.enrollMfa().subscribe({
      next: (response) => {
        this.loading = false;
        this.qrCode = this.sanitizer.bypassSecurityTrustHtml(response.qr_code_svg);
        this.secret = response.secret;
        this.factorId = response.factorId;
        this.result = {
          success: true,
          message: 'MFA enrollment successful! Scan the QR code with your authenticator app.',
          details: { factorId: response.factorId }
        };
      },
      error: (error) => {
        this.loading = false;
        this.result = {
          success: false,
          message: 'MFA enrollment failed',
          details: error
        };
      }
    });
  }

  testVerifyMfa(): void {
    if (!this.testCode || this.testCode.length !== 6) return;

    this.loading = true;
    this.result = null;

    this.authService.completeMfaSetup(this.factorId!, this.testCode).subscribe({
      next: (response) => {
        this.loading = false;
        this.result = {
          success: true,
          message: 'MFA verification successful! TOTP is now enabled.',
          details: response
        };
      },
      error: (error) => {
        this.loading = false;
        this.result = {
          success: false,
          message: 'MFA verification failed. Check your code and try again.',
          details: error
        };
      }
    });
  }
}