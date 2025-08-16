import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiService } from '../shared/api.service';

@Injectable({
  providedIn: 'root'
})
export class PaymentsService {

  constructor(private apiService: ApiService) {}

  getPayments = (url: string, options: any): Observable<any> => {
    return this.apiService.get(url, options).pipe(catchError(this.handleError));
  };

  updatePayments = (url: string, body:any, options: any): Observable<any> => {
    return this.apiService.put(url, body, options).pipe(catchError(this.handleError));
  };

  createPayments = (url: string, body:any, options: any): Observable<any> => {
    return this.apiService.post(url, body, options).pipe(catchError(this.handleError));
  };

  deactivatePayments = (url: string, options: any): Observable<any> => {
    return this.apiService.delete(url, options).pipe(catchError(this.handleError));
  };

  private handleError(error: any): Observable<never> {
    const errorMessage = error.message
      ? error.message
      : 'An unknown error occurred';
    console.error('An error occurred:', errorMessage);
    return throwError(() => error);
  }
}
