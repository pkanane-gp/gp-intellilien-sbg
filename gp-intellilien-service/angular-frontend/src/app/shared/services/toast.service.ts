import { Injectable } from '@angular/core';

export interface ToastOptions {
  type?: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  title?: string;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private isBrowser: boolean;

  constructor() {
    this.isBrowser = typeof window !== 'undefined';
  }

  /**
   * Show a toast notification using UIHub's toast system
   */
  show(message: string, options: ToastOptions = {}): void {
    if (!this.isBrowser) return;

    const {
      type = 'info',
      duration = 5000,
      title,
      position = 'top-right'
    } = options;

    // Use UIHub's toast system if available
    if (typeof (window as any).UIhub !== 'undefined' && (window as any).UIhub.toast) {
      (window as any).UIhub.toast({
        message,
        type,
        duration,
        title,
        position
      });
    } else {
      // Fallback to manual toast creation
      this.createManualToast(message, options);
    }
  }

  /**
   * Show success toast
   */
  success(message: string, title?: string): void {
    this.show(message, { type: 'success', title });
  }

  /**
   * Show error toast
   */
  error(message: string, title?: string): void {
    this.show(message, { type: 'error', title, duration: 7000 });
  }

  /**
   * Show warning toast
   */
  warning(message: string, title?: string): void {
    this.show(message, { type: 'warning', title });
  }

  /**
   * Show info toast
   */
  info(message: string, title?: string): void {
    this.show(message, { type: 'info', title });
  }

  /**
   * Fallback manual toast creation when UIHub is not available
   */
  private createManualToast(message: string, options: ToastOptions): void {
    const {
      type = 'info',
      duration = 5000,
      title,
      position = 'top-right'
    } = options;

    // Create toast container if it doesn't exist
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = `toast-container toast-${position}`;
      document.body.appendChild(container);
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Get icon based on type
    const iconMap = {
      success: 'check-circle',
      error: 'x-circle',
      warning: 'alert-triangle',
      info: 'info'
    };

    const icon = iconMap[type] || 'info';

    toast.innerHTML = `
      <div class="toast-content">
        <span class="u-icon u-icon-24 toast-icon">${icon}</span>
        <div class="toast-text">
          ${title ? `<div class="toast-title">${title}</div>` : ''}
          <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
          <span class="u-icon u-icon-16">x</span>
        </button>
      </div>
    `;

    // Add toast to container
    container.appendChild(toast);

    // Auto-remove after duration
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, duration);

    // Add click to close
    toast.addEventListener('click', () => {
      toast.remove();
    });
  }
}
