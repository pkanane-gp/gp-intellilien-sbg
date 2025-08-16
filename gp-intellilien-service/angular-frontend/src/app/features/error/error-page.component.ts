import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ErrorBoundaryComponent, AppError } from '../../shared/components/error-boundary/error-boundary.component';
import { AppErrorHandler } from '../../shared/services/error-handler.service';

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [CommonModule, ErrorBoundaryComponent],
  template: `
    <div class="error-page">
      <app-error-boundary 
        [error]="error" 
        [showDetails]="true"
        [onRetry]="retryFunction">
      </app-error-boundary>
    </div>
  `,
  styles: [`
    .error-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class ErrorPageComponent implements OnInit {
  error: AppError = {
    type: 'unknown',
    message: 'An unexpected error occurred.',
    retryable: true
  };

  retryFunction = () => {
    this.errorHandler.clearError();
    this.router.navigate(['/dashboard']);
  };

  constructor(
    private router: Router,
    private errorHandler: AppErrorHandler
  ) {
    // Get error from navigation state
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state?.['error']) {
      this.error = navigation.extras.state['error'];
    }
  }

  ngOnInit(): void {
    // Subscribe to current error
    this.errorHandler.currentError$.subscribe(error => {
      if (error) {
        this.error = error;
      }
    });
  }
}