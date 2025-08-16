import { Injectable } from '@angular/core';
import { of, Observable } from 'rxjs';

export interface SecurityPreferences {
  new_device_notifications: boolean;
  suspicious_activity_notifications: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class SecurityPreferencesService {

  constructor() { }

  getSecurityPreferences(): Observable<SecurityPreferences> {
    // Mock data for now
    return of({
      new_device_notifications: true,
      suspicious_activity_notifications: false,
    });
  }

  updateSecurityPreferences(preferences: SecurityPreferences): Observable<any> {
    // Mock data for now
    return of({ success: true });
  }
}
