import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiService } from '../shared/api.service';

@Injectable({
  providedIn: 'root'
})
export class TransactionsService {

  constructor(private apiService: ApiService) {}

  getTransactions = (url: string, options: any): Observable<any> => {
    return this.apiService.get(url, options).pipe(catchError(this.handleError));
  };

  createTransactions = (url: string, body: any, options: any): Observable<any> => {
    return this.apiService.post(url, body, options).pipe(catchError(this.handleError));
  };

  // getMerchantPayments = (url: string, options: any): Observable<any> => {
  //   return this.apiService.get(url, options).pipe(catchError(this.handleError));
  // };

  private handleError(error: any): Observable<never> {
    const errorMessage = error.message
      ? error.message
      : 'An unknown error occurred';
    console.error('An error occurred:', errorMessage);
    return throwError(() => error);
  }
}
