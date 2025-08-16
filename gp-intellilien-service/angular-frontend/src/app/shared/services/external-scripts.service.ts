import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class ExternalScriptsService {
  private isBrowser: boolean;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  /**
   * Safely check if hCaptcha is available
   */
  isHCaptchaAvailable(): boolean {
    return this.isBrowser && typeof window !== 'undefined' && 'hcaptcha' in window;
  }

  /**
   * Safely check if initUIcons is available
   */
  isInitUIconsAvailable(): boolean {
    return this.isBrowser && typeof window !== 'undefined' && 'initUIcons' in window;
  }

  /**
   * Safely execute hCaptcha operations
   */
  executeHCaptcha(operation: (hcaptcha: any) => void): void {
    if (this.isHCaptchaAvailable()) {
      try {
        operation((window as any).hcaptcha);
      } catch (error) {
        console.warn('ExternalScriptsService: Error executing hCaptcha operation:', error);
      }
    } else {
      console.warn('ExternalScriptsService: hCaptcha not available');
    }
  }

  /**
   * Safely execute initUIcons
   */
  executeInitUIcons(): void {
    if (this.isInitUIconsAvailable()) {
      try {
        (window as any).initUIcons();
      } catch (error) {
        console.warn('ExternalScriptsService: Error executing initUIcons:', error);
      }
    } else {
      console.warn('ExternalScriptsService: initUIcons not available');
    }
  }
}
