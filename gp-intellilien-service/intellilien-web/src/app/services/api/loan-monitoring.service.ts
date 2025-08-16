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
    // For now, simulate API call with mock data since we don't have a backend API
    return of([
      {
        id: 1,
        sourceLoanId: '11cef3cd-1c68-4f7a-b72b-b385c9af4bf6',
        sourceAccountId: '46974adf-4264-4408-99b8-c01257174a99',
        loanAmount: 75000,
        interestRate: 14.5,
        repaymentFrequency: 'Monthly',
        loanStartDate: new Date('2025-08-14'),
        loanEndDate: new Date('2027-08-14'),
        workflowStatus: 'RECEIVED',
        workflowLastUpdate: new Date(),
        createdAt: new Date()
      },
      {
        id: 2,
        sourceLoanId: 'c8ef4f86-f095-44b4-8020-61817feb019a',
        sourceAccountId: '46974adf-4264-4408-99b8-c01257174a99',
        loanAmount: 25000,
        interestRate: 15.5,
        repaymentFrequency: 'Monthly',
        loanStartDate: new Date('2025-08-14'),
        loanEndDate: new Date('2026-08-14'),
        workflowStatus: 'RECEIVED',
        workflowLastUpdate: new Date(),
        createdAt: new Date()
      },
      {
        id: 3,
        sourceLoanId: '43d9af01-e3dd-40fb-9a60-c117ac3d10e7',
        sourceAccountId: '3c69d5ad-b6f2-7ee6-fb8a-75374108af6b',
        loanAmount: 25000,
        interestRate: 15.0,
        repaymentFrequency: 'Monthly',
        loanStartDate: new Date('2025-08-14'),
        loanEndDate: new Date('2027-08-14'),
        workflowStatus: 'RECEIVED',
        workflowLastUpdate: new Date(),
        createdAt: new Date()
      }
    ]);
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
    // Simulate API call
    return of(true);
  }
}