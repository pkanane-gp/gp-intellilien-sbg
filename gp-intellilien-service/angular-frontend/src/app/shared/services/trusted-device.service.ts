import { Injectable } from '@angular/core';
import { of, Observable } from 'rxjs';

export interface TrustedDevice {
  id: string;
  device_name: string;
  last_seen: string;
  is_current_device: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TrustedDeviceService {

  constructor() { }

  getTrustedDevices(): Observable<TrustedDevice[]> {
    // Mock data for now
    return of([
      { id: '1', device_name: 'Chrome on Windows', last_seen: '2025-08-06', is_current_device: true },
      { id: '2', device_name: 'Safari on iPhone', last_seen: '2025-08-05', is_current_device: false },
      { id: '3', device_name: 'Firefox on Ubuntu', last_seen: '2025-08-04', is_current_device: false },
    ]);
  }

  revokeDevice(deviceId: string): Observable<any> {
    // Mock data for now
    return of({ success: true });
  }
}
