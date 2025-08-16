import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * icollect Design System Loading Spinner Component
 * 
 * Follows icollect design patterns for loading states.
 * Supports different sizes and contexts.
 */
@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="loading-container" [class]="containerClass">
      <div class="spinner" [class]="spinnerClass"></div>
      <p *ngIf="text" class="loading-text">{{ text }}</p>
    </div>
  `,
  styles: [`
    /* icollect Design System Loading Patterns */
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .loading-container.full-page {
      padding: 2rem;
      min-height: 200px;
    }

    .loading-container.inline {
      padding: 1rem;
      gap: 0.5rem;
      flex-direction: row;
    }

    /* icollect Standard Spinner */
    .spinner {
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    /* Spinner Sizes - following icollect patterns */
    .spinner.small {
      width: 16px;
      height: 16px;
      border: 2px solid #f3f3f3;
      border-top: 2px solid var(--primary-normal, #0065f0);
    }

    .spinner.medium {
      width: 20px;
      height: 20px;
      border: 2px solid #f3f3f3;
      border-top: 2px solid var(--primary-normal, #0065f0);
    }

    .spinner.large {
      width: 40px;
      height: 40px;
      border: 3px solid var(--grey-light, #f1f1f1);
      border-top: 3px solid var(--primary-normal, #0065f0);
    }

    /* icollect Typography */
    .loading-text {
      color: var(--grey-normal, #707070);
      font-size: 0.875rem;
      text-align: center;
      margin: 0;
    }

    .loading-container.inline .loading-text {
      margin-left: 0.5rem;
      margin-top: 0;
    }

    .loading-container.full-page .loading-text {
      margin-top: 1rem;
    }

    /* icollect Animation */
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class LoadingSpinnerComponent {
  @Input() text: string = 'Loading...';
  @Input() size: 'small' | 'medium' | 'large' = 'large';
  @Input() layout: 'full-page' | 'inline' = 'full-page';

  get containerClass(): string {
    return this.layout;
  }

  get spinnerClass(): string {
    return this.size;
  }
}