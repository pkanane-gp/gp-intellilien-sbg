import { Injectable } from '@angular/core';
import { ApiService } from '../shared/api.service';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ChequesService {
  constructor(private apiService: ApiService) {}

  verifyCheque = (url: string, body: any, options: any): Observable<any> => {
    return this.apiService.post(url, body, options).pipe(catchError(this.handleError));
  };

  private handleError(error: any): Observable<never> {
    const errorMessage = error.message
      ? error.message
      : 'An unknown error occurred';
    console.error('An error occurred:', errorMessage);
    return throwError(() => error);
  }
}
