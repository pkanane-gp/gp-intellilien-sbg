export interface LoanMonitoringRecord {
  id: number;
  sourceLoanId: string;
  sourceAccountId: string;
  loanAmount: number;
  interestRate: number;
  repaymentFrequency: string;
  loanStartDate: Date;
  loanEndDate: Date;
  workflowStatus: string;
  workflowLastUpdate: Date;
  processingNotes?: string;
  createdAt: Date;
}

export interface DashboardMetrics {
  totalLoans: number;
  totalAmount: number;
  averageInterestRate: number;
  statusBreakdown: Record<string, number>;
}