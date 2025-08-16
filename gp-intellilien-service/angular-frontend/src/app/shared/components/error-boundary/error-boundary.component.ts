import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

export interface AppError {
  type: 'network' | 'auth' | 'server' | 'client' | 'unknown';
  message: string;
  details?: string;
  code?: string | number;
  retryable?: boolean;
}

@Component({
  selector: 'app-error-boundary',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="error-container">
      <div class="error-card">
        <div class="error-icon">
          <i [class]="getIconClass()"></i>
        </div>
        
        <h2 class="error-title">{{ getTitle() }}</h2>
        <p class="error-message">{{ error.message }}</p>
        
        <div class="error-details" *ngIf="error.details && showDetails">
          <details>
            <summary>Technical Details</summary>
            <pre>{{ error.details }}</pre>
          </details>
        </div>
        
        <div class="error-actions">
          <button 
            *ngIf="error.retryable" 
            class="btn btn-primary" 
            (click)="onRetryClick()">
            <i class="uil uil-refresh"></i> Try Again
          </button>
          
          <button 
            class="btn btn-secondary" 
            (click)="goHome()">
            <i class="uil uil-home"></i> Go Home
          </button>
          
          <button 
            class="btn btn-outline" 
            (click)="goBack()">
            <i class="uil uil-arrow-left"></i> Go Back
          </button>
        </div>
        
        <div class="error-help">
          <p>Need help? <a href="mailto:support@gpbrokerage.com">Contact Support</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .error-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 60vh;
      padding: 2rem;
    }
    
    .error-card {
      background: white;
      border-radius: 12px;
      padding: 3rem;
      text-align: center;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
      max-width: 500px;
      width: 100%;
    }
    
    .error-icon {
      font-size: 4rem;
      margin-bottom: 1.5rem;
    }
    
    .error-icon .network { color: #f39c12; }
    .error-icon .auth { color: #e74c3c; }
    .error-icon .server { color: #e67e22; }
    .error-icon .client { color: #9b59b6; }
    .error-icon .unknown { color: #95a5a6; }
    
    .error-title {
      color: #2c3e50;
      margin-bottom: 1rem;
      font-size: 1.5rem;
    }
    
    .error-message {
      color: #7f8c8d;
      margin-bottom: 2rem;
      line-height: 1.6;
    }
    
    .error-details {
      margin-bottom: 2rem;
      text-align: left;
    }
    
    .error-details summary {
      cursor: pointer;
      color: #3498db;
      margin-bottom: 0.5rem;
    }
    
    .error-details pre {
      background: #f8f9fa;
      padding: 1rem;
      border-radius: 4px;
      font-size: 0.875rem;
      overflow-x: auto;
    }
    
    .error-actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
      margin-bottom: 2rem;
    }
    
    .btn {
      padding: 0.75rem 1.5rem;
      border-radius: 6px;
      border: none;
      cursor: pointer;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      transition: all 0.2s;
    }
    
    .btn-primary {
      background: #3498db;
      color: white;
    }
    
    .btn-primary:hover {
      background: #2980b9;
    }
    
    .btn-secondary {
      background: #95a5a6;
      color: white;
    }
    
    .btn-secondary:hover {
      background: #7f8c8d;
    }
    
    .btn-outline {
      background: transparent;
      color: #3498db;
      border: 1px solid #3498db;
    }
    
    .btn-outline:hover {
      background: #3498db;
      color: white;
    }
    
    .error-help {
      color: #7f8c8d;
      font-size: 0.875rem;
    }
    
    .error-help a {
      color: #3498db;
      text-decoration: none;
    }
    
    .error-help a:hover {
      text-decoration: underline;
    }
  `]
})
export class ErrorBoundaryComponent {
  @Input() error!: AppError;
  @Input() showDetails = false;
  @Input() onRetry?: () => void;

  constructor(private router: Router) {}

  getIconClass(): string {
    const baseClass = 'uil';
    switch (this.error.type) {
      case 'network': return `${baseClass} uil-wifi-slash network`;
      case 'auth': return `${baseClass} uil-lock-access auth`;
      case 'server': return `${baseClass} uil-server-network-alt server`;
      case 'client': return `${baseClass} uil-bug client`;
      default: return `${baseClass} uil-exclamation-triangle unknown`;
    }
  }

  getTitle(): string {
    switch (this.error.type) {
      case 'network': return 'Connection Problem';
      case 'auth': return 'Authentication Error';
      case 'server': return 'Server Error';
      case 'client': return 'Application Error';
      default: return 'Something Went Wrong';
    }
  }

  onRetryClick(): void {
    if (this.onRetry) {
      this.onRetry();
    }
  }

  goHome(): void {
    this.router.navigate(['/dashboard']);
  }

  goBack(): void {
    window.history.back();
  }
}