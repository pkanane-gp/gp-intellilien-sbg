import { Injectable } from '@angular/core';
import { ApiService } from '../shared/api.service';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  constructor(private apiService: ApiService) {}

  getSettings = (url: string, options: any): Observable<any> => {
    return this.apiService.get(url, options).pipe(catchError(this.handleError));
  };

  private handleError(error: any): Observable<never> {
    const errorMessage = error.message
      ? error.message
      : 'An unknown error occurred';
    console.error('An error occurred:', errorMessage);
    return throwError(() => error);
  }
}
