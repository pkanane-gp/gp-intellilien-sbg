import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class StatusesService {

  constructor(private apiService: ApiService) {}

  getStatuses = (url: string, options: any): Observable<any> => {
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
