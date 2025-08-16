import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../shared/services/auth/auth.service';
import { TrustedDevice, TrustedDeviceService } from '../../../shared/services/trusted-device.service';
import { SecurityPreferences, SecurityPreferencesService } from '../../../shared/services/security-preferences.service';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-security-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './security-settings.component.html',
  styleUrls: ['./security-settings.component.css']
})
export class SecuritySettingsComponent implements OnInit {
  isMfaEnabled = false;
  backupCodes: string[] = [];
  trustedDevices: TrustedDevice[] = [];
  securityPreferencesForm: FormGroup;
  error: string | null = null;
  success: string | null = null;

  constructor(
    private authService: AuthService,
    private trustedDeviceService: TrustedDeviceService,
    private securityPreferencesService: SecurityPreferencesService,
    private fb: FormBuilder
  ) {
    this.securityPreferencesForm = this.fb.group({
      new_device_notifications: [true],
      suspicious_activity_notifications: [false]
    });
  }

  ngOnInit(): void {
    // In a real application, you would get the MFA status from the AuthService
    // For now, we'll just assume it's enabled if the user is on this page.
    this.isMfaEnabled = true; 
    this.loadTrustedDevices();
    this.loadSecurityPreferences();
  }

  disableMfa(): void {
    if (confirm('Are you sure you want to disable MFA?')) {
      this.authService.unenrollMfa().subscribe({
        next: () => {
          this.isMfaEnabled = false;
          this.success = 'MFA has been disabled successfully.';
        },
        error: (err) => {
          this.error = 'Failed to disable MFA. Please try again.';
          console.error(err);
        }
      });
    }
  }

  viewBackupCodes(): void {
    this.authService.getBackupCodes().subscribe({
      next: (codes) => {
        this.backupCodes = codes;
      },
      error: (err) => {
        this.error = 'Failed to retrieve backup codes.';
        console.error(err);
      }
    });
  }

  loadTrustedDevices(): void {
    this.trustedDeviceService.getTrustedDevices().subscribe({
      next: (devices) => {
        this.trustedDevices = devices;
      },
      error: (err) => {
        this.error = 'Failed to load trusted devices.';
        console.error(err);
      }
    });
  }

  revokeDevice(deviceId: string): void {
    if (confirm('Are you sure you want to revoke this device?')) {
      this.trustedDeviceService.revokeDevice(deviceId).subscribe({
        next: () => {
          this.success = 'Device has been revoked successfully.';
          this.loadTrustedDevices();
        },
        error: (err) => {
          this.error = 'Failed to revoke device.';
          console.error(err);
        }
      });
    }
  }

  loadSecurityPreferences(): void {
    this.securityPreferencesService.getSecurityPreferences().subscribe({
      next: (prefs) => {
        this.securityPreferencesForm.patchValue(prefs);
      },
      error: (err) => {
        this.error = 'Failed to load security preferences.';
        console.error(err);
      }
    });
  }

  updateSecurityPreferences(): void {
    if (this.securityPreferencesForm.valid) {
      this.securityPreferencesService.updateSecurityPreferences(this.securityPreferencesForm.value).subscribe({
        next: () => {
          this.success = 'Security preferences have been updated successfully.';
        },
        error: (err) => {
          this.error = 'Failed to update security preferences.';
          console.error(err);
        }
      });
    }
  }
}