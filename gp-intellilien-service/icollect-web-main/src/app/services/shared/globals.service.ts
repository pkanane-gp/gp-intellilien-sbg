import { Injectable } from '@angular/core';
import { SettingsService } from '../settings/settings.service';
import { environment } from '../../../environment/environment';
import { catchError } from 'rxjs/operators';
import { EMPTY, throwError, firstValueFrom } from 'rxjs';
import { HelpersService } from './helpers.service';
import { SystemSettings } from '../../types/general';

@Injectable({
  providedIn: 'root',
})
export class GlobalsService {
  private initialized = false;
  private settings!: SystemSettings;

  constructor(
    private settingsService: SettingsService,
    private helpers: HelpersService,
  ) {}

  async initGlobals(): Promise<void> {
    if (this.initialized) return;

    try {
      await this.fetchSettings();
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize globals:', error);
    }
  }

  private async fetchSettings(): Promise<void> {
    try {
      const response: any = await firstValueFrom(
        this.settingsService.getSettings(`${environment.ICOLLECT_API_URL}/settings`, {}).pipe(
          catchError((error) => {
            this.helpers.triggerToast(
              error?.error?.data?.uiMessage || 'Failed to fetch settings',
              "Settings",
              "error"
            );
            return throwError(() => error);
          })
        )
      );

      this.settings = response?.data || {};
    } catch (error) {
      throw error;
    }
  }

  getSettings(): SystemSettings {
    return this.settings;
  }
}
