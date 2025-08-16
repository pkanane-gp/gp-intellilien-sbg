import { HttpClient, HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  constructor(private httpClient: HttpClient) {}

  get<T>(url: string, options: HttpOptions): Observable<T> {
    return this.httpClient.get<T>(url, options) as Observable<T>;
  }

  post<T>(url: string, body: object, options: HttpOptions): Observable<T> {
    return this.httpClient.post<T>(url, body, options) as Observable<T>;
  }
  
  patch<T>(url: string, body: object, options: HttpOptions): Observable<T> {
    return this.httpClient.patch<T>(url, body, options) as Observable<T>;
  }
  
  put<T>(url: string, body: object, options: HttpOptions): Observable<T> {
    return this.httpClient.put<T>(url, body, options) as Observable<T>;
  }

  delete<T>(url: string, options: HttpDeleteOptions): Observable<T> {
    return this.httpClient.delete<T>(url, options) as Observable<T>;
  }
}

type HttpOptions = {
  headers?: HttpHeaders | Record<string, string | string[]>;
  observe: 'events';
  context?: HttpContext;
  params?: HttpParams | Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>>;
  reportProgress?: boolean;
  responseType?: 'json';
  withCredentials?: boolean;
  transferCache?: {
      includeHeaders?: string[];
  } | boolean;
}

type HttpDeleteOptions = {
  headers?: HttpHeaders | Record<string, string | string[]>;
  context?: HttpContext;
  observe?: 'body';
  params?: HttpParams | Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>>;
  reportProgress?: boolean;
  responseType: 'json';
  withCredentials?: boolean;
  body?: any | null;
}