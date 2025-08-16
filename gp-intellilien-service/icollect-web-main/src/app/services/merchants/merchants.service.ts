import { Injectable } from '@angular/core';
import { ApiService } from '../shared/api.service';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MerchantsService {
  constructor(private apiService: ApiService) {}

  getMerchants = (url: string, options: any): Observable<any> => {
    return this.apiService.get(url, options).pipe(catchError(this.handleError));
  };

  createMerchants = (url: string, body: any, options: any): Observable<any> => {
    return this.apiService.post(url, body, options).pipe(catchError(this.handleError));
  };

  updateMerchants = (url: string, body: any, options: any): Observable<any> => {
    return this.apiService.put(url, body, options).pipe(catchError(this.handleError));
  };

  getMerchantPayments = (url: string, options: any): Observable<any> => {
    return this.apiService.get(url, options).pipe(catchError(this.handleError));
  };

  getMerchantLabels = (url: string, options: any): Observable<any> => {
    return this.apiService.get(url, options).pipe(catchError(this.handleError));
  };

  updateMerchantLabels = (url: string, body: any, options: any): Observable<any> => {
    return this.apiService.put(url, body, options).pipe(catchError(this.handleError));
  };

  getMerchantNarrationFields = (url: string, options: any): Observable<any> => {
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
