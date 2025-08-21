import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { LoanMonitoringRecord, DashboardMetrics } from '../../models/loan-monitoring.model';

@Injectable({
  providedIn: 'root'
})
export class LoanMonitoringService {
  private apiUrl = `${environment.apiUrl}/loan-monitoring`;

  constructor(private http: HttpClient) {}

  getLoans(): Observable<LoanMonitoringRecord[]> {
    return this.http.get<LoanMonitoringRecord[]>(`${environment.apiUrl}/loan-monitoring`);
  }

  getLoanById(id: number): Observable<LoanMonitoringRecord> {
    return this.http.get<LoanMonitoringRecord>(`${environment.apiUrl}/loan-monitoring/${id}`);
  }

  getDashboardMetrics(): Observable<DashboardMetrics> {
    return this.getLoans().pipe(
      map(loans => ({
        totalLoans: loans.length,
        totalAmount: loans.reduce((sum, loan) => sum + loan.loanAmount, 0),
        averageInterestRate: loans.reduce((sum, loan) => sum + loan.interestRate, 0) / loans.length,
        statusBreakdown: loans.reduce((acc, loan) => {
          acc[loan.workflowStatus] = (acc[loan.workflowStatus] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      }))
    );
  }

  updateLoanStatus(id: number, status: string, notes?: string): Observable<boolean> {
    const payload = { status, notes };
    return this.http.put<any>(`${environment.apiUrl}/loan-monitoring/${id}/status`, payload)
      .pipe(map(() => true));
  }
}