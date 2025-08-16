import { Component, OnInit, resource, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { UserService, User } from '../../shared/services/user.service';
import { AuthService } from '../../shared/services/auth/auth.service';
import { User as AuthUser } from '../../shared/services/auth/auth-state-manager.service';
import { ToastService } from '../../shared/services/toast.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, LoadingSpinnerComponent],
  templateUrl: './user-management.component.html',
  styleUrls: ['./user-management.component.css']
})
export class UserManagementComponent implements OnInit {
  // ✨ Angular Resource API Implementation
  searchSignal = signal('');
  pageSignal = signal(1);
  refreshSignal = signal(0);

  // Current user for permissions (initialized in constructor)
  currentUser: AuthUser | null = null;

  // Users Resource with search and pagination
  usersResource = resource({
    loader: () => {
      const params = {
        page: this.pageSignal(),
        limit: 20,
        search: this.searchSignal() || undefined,
        organization_id: this.currentUser?.organization_id
      };

      console.log('🔄 Loading users with params:', params);
      return this.userService.getUsers(params).toPromise()
        .then(response => {
          if (response?.success) {
            return {
              users: response.data,
              pagination: response.pagination
            };
          }
          throw new Error('Failed to load users');
        });
    }
  });

  // Roles Resource
  rolesResource = resource({
    loader: () => {
      console.log('🔄 Loading roles');
      return this.userService.getRoles().toPromise()
        .then(response => {
          if (response?.success) {
            return response.roles;
          }
          throw new Error('Failed to load roles');
        });
    }
  });

  // Computed values
  users = computed(() => this.usersResource.value()?.users || []);
  pagination = computed(() => this.usersResource.value()?.pagination || { total: 0, pages: 0, current: 1 });
  roles = computed(() => this.rolesResource.value() || []);

  // UI State
  actionLoading = signal<string | null>(null);
  success: string | null = null;
  error: string | null = null;

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private toastService: ToastService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }
  }

  // ✨ Resource API Methods
  onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    const searchValue = target.value;
    this.searchSignal.set(searchValue);
    this.pageSignal.set(1); // Reset to first page when searching
  }

  clearSearch(): void {
    this.searchSignal.set('');
    this.pageSignal.set(1);
    const searchInput = document.getElementById('user_search') as HTMLInputElement;
    if (searchInput) searchInput.value = '';
  }

  // Navigation
  navigateToInviteUser(): void {
    this.router.navigate(['/invite-user']);
  }

  // ✨ User actions with Resource API
  resendInvitation(user: User): void {
    if (confirm(`Resend invitation to ${user.email}?`)) {
      this.actionLoading.set(`resend-${user.id}`);
      console.log('🔄 Resending invitation to:', user.email);

      this.userService.resendInvitation(user.id).subscribe({
        next: () => {
          this.actionLoading.set(null);
          this.toastService.success(
            `Invitation resent to ${user.email}`,
            'Invitation Resent'
          );
          // Refresh users list
          this.usersResource.reload();
        },
        error: (error) => {
          this.actionLoading.set(null);
          const errorMessage = error.error?.error || 'Failed to resend invitation';
          this.toastService.error(
            errorMessage,
            'Resend Failed'
          );
        }
      });
    }
  }

  deactivateUser(user: User): void {
    if (user.email === this.currentUser?.email) {
      this.toastService.error(
        'You cannot deactivate your own account',
        'Action Not Allowed'
      );
      return;
    }

    if (confirm(`Deactivate user ${user.full_name} (${user.email})?`)) {
      this.actionLoading.set(`deactivate-${user.id}`);
      console.log('🔄 Deactivating user:', user.email);

      this.userService.deactivateUser(user.id).subscribe({
        next: () => {
          this.actionLoading.set(null);
          this.toastService.success(
            `User ${user.full_name} has been deactivated`,
            'User Deactivated'
          );
          // Refresh users list
          this.usersResource.reload();
        },
        error: (error) => {
          this.actionLoading.set(null);
          const errorMessage = error.error?.error || 'Failed to deactivate user';
          this.toastService.error(
            errorMessage,
            'Deactivation Failed'
          );
        }
      });
    }
  }

  activateUser(user: User): void {
    if (confirm(`Activate user ${user.full_name} (${user.email})?`)) {
      this.actionLoading.set(`activate-${user.id}`);
      console.log('🔄 Activating user:', user.email);

      this.userService.activateUser(user.id).subscribe({
        next: () => {
          this.actionLoading.set(null);
          this.toastService.success(
            `User ${user.full_name} has been activated`,
            'User Activated'
          );
          // Refresh users list
          this.usersResource.reload();
        },
        error: (error) => {
          this.actionLoading.set(null);
          const errorMessage = error.error?.error || 'Failed to activate user';
          this.toastService.error(
            errorMessage,
            'Activation Failed'
          );
        }
      });
    }
  }

  // ✨ Pagination with Resource API
  goToPage(page: number): void {
    const totalPages = this.pagination().pages;
    if (page >= 1 && page <= totalPages) {
      this.pageSignal.set(page);
    }
  }

  previousPage(): void {
    const currentPage = this.pageSignal();
    if (currentPage > 1) {
      this.pageSignal.set(currentPage - 1);
    }
  }

  nextPage(): void {
    const currentPage = this.pageSignal();
    const totalPages = this.pagination().pages;
    if (currentPage < totalPages) {
      this.pageSignal.set(currentPage + 1);
    }
  }

  // Utility methods
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  getUserStatusClass(user: User): string {
    if (user.id && user.id.startsWith('pending_')) return 'status-pending';
    if (!user.is_active) return 'status-inactive';
    return 'status-active';
  }

  getUserStatusText(user: User): string {
    if (user.id && user.id.startsWith('pending_')) return 'Pending';
    if (!user.is_active) return 'Inactive';
    return 'Active';
  }

  // Track by function for ngFor performance
  trackByUser(index: number, user: User): string {
    return user.id;
  }

  // Check if user is pending (for display logic)
  isPendingUser(user: User): boolean {
    return !!(user.id && user.id.startsWith('pending_'));
  }

  // Check if action is loading
  isActionLoading(action: string, userId: string): boolean {
    return this.actionLoading() === `${action}-${userId}`;
  }

  // Clear success/error messages
  clearMessages(): void {
    this.success = null;
    this.error = null;
  }
}