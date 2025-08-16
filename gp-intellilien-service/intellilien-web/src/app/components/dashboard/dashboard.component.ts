import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoanMonitoringService } from '../../services/api/loan-monitoring.service';
import { DashboardMetrics } from '../../models/loan-monitoring.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  metrics: DashboardMetrics | null = null;
  loading = true;
  error: string | null = null;

  constructor(private loanService: LoanMonitoringService) {}

  ngOnInit(): void {
    this.loadMetrics();
  }

  loadMetrics(): void {
    this.loanService.getDashboardMetrics().subscribe({
      next: (data) => {
        this.metrics = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load dashboard metrics';
        this.loading = false;
        console.error('Error loading metrics:', err);
      }
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  getStatusEntries(): [string, number][] {
    return this.metrics ? Object.entries(this.metrics.statusBreakdown) : [];
  }
}