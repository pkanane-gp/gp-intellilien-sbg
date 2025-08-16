import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class DeviceInfoService {
  private isBrowser: boolean;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  public getDeviceFingerprint(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    return window.navigator.userAgent;
  }

  public storeDeviceFingerprint(): void {
    if (!this.isBrowser) {
      return;
    }
    const fingerprint = this.getDeviceFingerprint();
    if (fingerprint) {
      localStorage.setItem('device_fingerprint', fingerprint);
    }
  }

  public isNewDevice(): boolean {
    if (!this.isBrowser) {
      return false;
    }
    const storedFingerprint = localStorage.getItem('device_fingerprint');
    const currentFingerprint = this.getDeviceFingerprint();
    return storedFingerprint !== currentFingerprint;
  }
}
