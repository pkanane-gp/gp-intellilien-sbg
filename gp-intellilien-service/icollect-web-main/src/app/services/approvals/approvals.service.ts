import { Injectable } from '@angular/core';
import { ApiService } from '../shared/api.service';
import { Observable, catchError, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApprovalsService {

  constructor(private apiService: ApiService) {}

  getApprovals = (url: string, options: any): Observable<any> => {
      return this.apiService.get(url, options).pipe(catchError(this.handleError));
    };
  
  postApprovals = (url:string, body:any, options:any): Observable<any> => {
    return this.apiService.post(url, body, options).pipe(catchError(this.handleError));
  }
  
    private handleError(error: any): Observable<never> {
      const errorMessage = error.message
        ? error.message
        : 'An unknown error occurred';
      console.error('An error occurred:', errorMessage);
      return throwError(() => error);
    }
}
