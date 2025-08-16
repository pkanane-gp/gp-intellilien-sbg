import { Injectable, ErrorHandler, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AppError } from '../components/error-boundary/error-boundary.component';

@Injectable({
  providedIn: 'root'
})
export class AppErrorHandler implements ErrorHandler {
  private currentErrorSubject = new BehaviorSubject<AppError | null>(null);
  public currentError$ = this.currentErrorSubject.asObservable();
  private isBrowser: boolean;

  constructor(
    @Inject(PLATFORM_ID) platformId: Object,
    private router: Router
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  handleError(error: any): void {
    console.error('Global error handler:', error);
    
    const appError = this.mapToAppError(error);
    this.currentErrorSubject.next(appError);
    
    // Only navigate in browser
    if (this.isBrowser) {
      this.router.navigate(['/error'], { 
        state: { error: appError } 
      });
    }
  }

  handleHttpError(error: any): AppError {
    if (error.status === 0) {
      return {
        type: 'network',
        message: 'Unable to connect to the server. Please check your internet connection.',
        retryable: true,
        code: error.status
      };
    }

    if (error.status === 401) {
      return {
        type: 'auth',
        message: 'Your session has expired. Please log in again.',
        retryable: false,
        code: error.status
      };
    }

    if (error.status === 403) {
      return {
        type: 'auth',
        message: 'You don\'t have permission to access this resource.',
        retryable: false,
        code: error.status
      };
    }

    if (error.status >= 500) {
      return {
        type: 'server',
        message: 'The server is experiencing issues. Please try again later.',
        retryable: true,
        code: error.status
      };
    }

    if (error.status >= 400) {
      return {
        type: 'client',
        message: error.error?.message || 'There was a problem with your request.',
        retryable: false,
        code: error.status
      };
    }

    return {
      type: 'unknown',
      message: 'An unexpected error occurred. Please try again.',
      retryable: true,
      details: error.message
    };
  }

  private mapToAppError(error: any): AppError {
    // Handle HTTP errors
    if (error.status !== undefined) {
      return this.handleHttpError(error);
    }

    // Handle network errors
    if (error.name === 'NetworkError' || error.message?.includes('fetch')) {
      return {
        type: 'network',
        message: 'Network connection failed. Please check your internet connection.',
        retryable: true
      };
    }

    // Handle authentication errors
    if (error.message?.includes('auth') || error.message?.includes('token')) {
      return {
        type: 'auth',
        message: 'Authentication failed. Please log in again.',
        retryable: false
      };
    }

    // Default error
    return {
      type: 'unknown',
      message: 'An unexpected error occurred. Please try again.',
      details: error.message || error.toString(),
      retryable: true
    };
  }

  clearError(): void {
    this.currentErrorSubject.next(null);
  }

  showError(error: AppError): void {
    this.currentErrorSubject.next(error);
  }
}

// Global error handler provider
export const ERROR_HANDLER_PROVIDER = {
  provide: ErrorHandler,
  useClass: AppErrorHandler
};