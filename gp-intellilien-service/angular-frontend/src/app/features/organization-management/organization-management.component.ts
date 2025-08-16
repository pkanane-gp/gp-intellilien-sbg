import { Component, OnInit, resource, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { OrganizationService, CSVUploadResult, CSVUploadHistory } from '../../shared/services/organization.service';
import { Organization } from '../../shared/types/database.types';
import { SettingsService } from '../../shared/services/settings.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-organization-management',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule, RouterLink, LoadingSpinnerComponent],
  templateUrl: './organization-management.component.html',
  styleUrls: ['./organization-management.component.css']
})
export class OrganizationManagementComponent implements OnInit {
  // Legacy data for backward compatibility
  organizations: Organization[] = [];
  filteredOrganizations: Organization[] = [];
  selectedOrganization: Organization | null = null;
  showCSVUpload = false;
  loading = false;
  error: string | null = null;
  success: string | null = null;
  searchTerm = '';

  // ✨ Angular Resource API Implementation
  searchSignal = signal('');
  refreshSignal = signal(0);

  // Organizations Resource
  organizationsResource = resource({
    loader: () => {
      console.log('🔄 Loading organizations via Resource API');
      return this.organizationService.getOrganizations().toPromise()
        .then(response => {
          if (response) {
            this.organizations = response; // Update legacy array
            this.filterOrganizations(); // Apply filtering
            return response;
          }
          throw new Error('Failed to load organizations');
        });
    }
  });

  // Upload History Resource  
  uploadHistoryResource = resource({
    loader: () => {
      console.log('🔄 Loading upload history via Resource API');
      return this.organizationService.getCSVUploadHistory(1).toPromise()
        .then((response: CSVUploadHistory[] | undefined) => {
          if (response) {
            this.uploadHistory = response; // Update legacy array
            return response;
          }
          return [];
        })
        .catch(error => {
          console.error('Failed to load upload history:', error);
          return [];
        });
    }
  });

  // Forms
  permissionForm: FormGroup;

  // CSV Upload
  selectedFile: File | null = null;
  uploadResult: CSVUploadResult | null = null;
  uploadHistory: CSVUploadHistory[] = [];
  availablePermissions: any[] = [];
  availableRoutes: any[] = [];

  // Permission Configuration
  permissionConfigTab = 0;
  manualPermissions: {
    role_id: number;
    role_name: string;
    permission_name: string;
    endpoint_method: string;
    endpoint_path: string;
    is_required: boolean;
  }[] = [];
  availableRoles: { value: string, label: string }[] = [];

  constructor(
    private organizationService: OrganizationService,
    private settingsService: SettingsService,
    private formBuilder: FormBuilder,
    private router: Router
  ) {
    this.permissionForm = this.formBuilder.group({
      roleId: ['', Validators.required],
      permissionName: ['', Validators.required],
      endpointMethod: ['', Validators.required],
      endpointPath: ['', Validators.required],
      isRequired: [true]
    });
  }

  ngOnInit(): void {
    this.loadOrganizations();
    this.loadAvailablePermissions();
    this.loadAvailableRoutes();
    this.loadAvailableRoles();
  }

  loadOrganizations(): void {
    this.loading = true;
    this.error = null;

    this.organizationService.getOrganizations().subscribe({
      next: (organizations) => {
        this.organizations = organizations;
        this.filteredOrganizations = organizations;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load organizations: ' + error.message;
        this.loading = false;
      }
    });
  }

  loadAvailablePermissions(): void {
    this.organizationService.getAvailablePermissions().subscribe({
      next: (permissions) => {
        this.availablePermissions = permissions;
      },
      error: (error) => {
        console.error('Failed to load permissions:', error);
      }
    });
  }

  loadAvailableRoutes(): void {
    this.organizationService.getAvailableRoutes().subscribe({
      next: (routes) => {
        this.availableRoutes = routes;
      },
      error: (error) => {
        console.error('Failed to load routes:', error);
      }
    });
  }

  loadAvailableRoles(): void {
    this.settingsService.getRolesForDropdown().subscribe({
      next: (roles) => {
        this.availableRoles = roles;
      },
      error: (error) => {
        console.error('Failed to load roles:', error);
      }
    });
  }

  navigateToCreateBrokerage(): void {
    this.router.navigate(['/onboard-brokerage']);
  }

  onSelectOrganization(organization: Organization): void {
    this.selectedOrganization = organization;
    this.showCSVUpload = true;
    this.loadCSVUploadHistory();
  }

  onFileSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (file && file.type === 'text/csv') {
      this.selectedFile = file;
      this.error = null;
    } else {
      this.error = 'Please select a valid CSV file';
      this.selectedFile = null;
    }
  }

  onUploadCSV(): void {
    if (!this.selectedFile || !this.selectedOrganization) {
      this.error = 'Please select a file and organization';
      return;
    }

    this.loading = true;
    this.error = null;
    this.uploadResult = null;

    const orgId = this.selectedOrganization.organization_id || this.selectedOrganization.id;
    const organizationId = typeof orgId === 'string' ? parseInt(orgId, 10) : orgId;

    this.organizationService.uploadPermissionCSV(organizationId!, this.selectedFile).subscribe({
      next: (result) => {
        this.uploadResult = result;
        this.loading = false;

        if (result.success) {
          this.success = `Successfully processed ${result.processed_rows} permission configurations!`;
          this.loadCSVUploadHistory();
        } else {
          this.error = result.message;
        }

        // Reset file input
        this.selectedFile = null;
        const fileInput = document.getElementById('csvFile') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      },
      error: (error) => {
        this.error = 'Failed to upload CSV: ' + error.message;
        this.loading = false;
      }
    });
  }

  loadCSVUploadHistory(): void {
    if (!this.selectedOrganization) return;

    const orgId = this.selectedOrganization.organization_id || this.selectedOrganization.id;
    const organizationId = typeof orgId === 'string' ? parseInt(orgId, 10) : orgId;

    this.organizationService.getCSVUploadHistory(organizationId!).subscribe({
      next: (history) => {
        this.uploadHistory = history;
      },
      error: (error) => {
        console.error('Failed to load upload history:', error);
      }
    });
  }

  downloadTemplate(): void {
    this.organizationService.downloadCSVTemplate();
  }



  openCSVUpload(organization: Organization): void {
    this.selectedOrganization = organization;
    this.showCSVUpload = true;
    this.uploadResult = null;
    this.error = null;
    this.success = null;
    this.permissionConfigTab = 0; // Default to manual entry tab
    this.manualPermissions = []; // Clear any existing manual permissions
    this.clearPermissionForm(); // Reset the form
    this.loadAvailableRoles(); // Reload roles to ensure we have the latest
    this.loadCSVUploadHistory();
  }

  closeCSVUpload(): void {
    this.showCSVUpload = false;
    this.selectedOrganization = null;
    this.selectedFile = null;
    this.uploadResult = null;
    this.uploadHistory = [];
    this.error = null;
    this.success = null;
    this.permissionConfigTab = 0;
    this.manualPermissions = [];
    this.clearPermissionForm();
  }

  clearMessages(): void {
    this.error = null;
    this.success = null;
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'completed': return 'badge-success';
      case 'failed': return 'badge-error';
      case 'processing': return 'badge-warning';
      case 'pending': return 'badge-info';
      default: return 'badge-secondary';
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }

  // New methods for table functionality
  searchOrganizations(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value.toLowerCase();
    this.filterOrganizations();
  }

  filterOrganizations(): void {
    if (!this.searchTerm) {
      this.filteredOrganizations = this.organizations;
    } else {
      this.filteredOrganizations = this.organizations.filter(org =>
        org.organization_name.toLowerCase().includes(this.searchTerm) ||
        (org.description && org.description.toLowerCase().includes(this.searchTerm))
      );
    }
  }

  clearFilters(): void {
    this.searchTerm = '';
    const searchInput = document.getElementById('organization_search') as HTMLInputElement;
    if (searchInput) searchInput.value = '';
    this.filteredOrganizations = this.organizations;
  }

  trackByOrganization(index: number, org: Organization): string {
    return org.organization_id;
  }

  viewOrganizationDetails(org: Organization): void {
    // TODO: Implement organization details view
    console.log('View details for organization:', org);
  }

  deleteOrganization(org: Organization): void {
    // Prevent deletion of master organization
    if (org.is_master) {
      this.error = 'Cannot delete the master organization.';
      return;
    }

    // Prevent action if loading
    if (this.loading) {
      return;
    }

    // Confirm deletion
    const confirmDelete = confirm(
      `Are you sure you want to delete "${org.organization_name || org.name}"?\n\n` +
      'This action cannot be undone and will permanently remove the organization and all associated data.'
    );

    if (!confirmDelete) {
      return;
    }

    this.loading = true;
    this.clearMessages();

    // Use the correct ID field - could be 'id' or 'organization_id'
    const orgId = org.id || org.organization_id;

    if (!orgId) {
      this.error = 'Cannot delete organization: Invalid organization ID.';
      this.loading = false;
      return;
    }

    // Convert to string if it's a number
    const orgIdString = String(orgId);

    this.organizationService.deleteOrganization(orgIdString).subscribe({
      next: () => {
        this.loading = false;
        this.success = `Organization "${org.organization_name || org.name}" has been deleted successfully.`;

        // Remove the organization from the local list
        this.organizations = this.organizations.filter(o => String(o.id || o.organization_id) !== orgIdString);
        this.filteredOrganizations = this.filteredOrganizations.filter(o => String(o.id || o.organization_id) !== orgIdString);
      },
      error: (error) => {
        this.loading = false;
        console.error('Error deleting organization:', error);

        let errorMessage = 'An unexpected error occurred while deleting the organization.';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.error = `Failed to delete organization: ${errorMessage}`;
      }
    });
  }

  stringify(obj: unknown): string {
    return JSON.stringify(obj);
  }



  // Permission Configuration Methods
  selectPermissionTab(tabIndex: number): void {
    this.permissionConfigTab = tabIndex;
  }

  addPermissionEntry(): void {
    if (this.permissionForm.valid) {
      const formValue = this.permissionForm.value;
      const selectedRole = this.availableRoles.find(role => role.value === formValue.roleId);
      const permission = {
        role_id: formValue.roleId,
        role_name: selectedRole?.label || 'Unknown Role',
        permission_name: formValue.permissionName,
        endpoint_method: formValue.endpointMethod,
        endpoint_path: formValue.endpointPath,
        is_required: formValue.isRequired
      };

      this.manualPermissions.push(permission);
      this.clearPermissionForm();
    }
  }

  removePermissionEntry(index: number): void {
    this.manualPermissions.splice(index, 1);
  }

  clearPermissionForm(): void {
    this.permissionForm.reset({
      roleId: '',
      permissionName: '',
      endpointMethod: '',
      endpointPath: '',
      isRequired: true
    });
  }

  clearSelectedFile(): void {
    this.selectedFile = null;
    const fileInput = document.getElementById('csvFile') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  submitManualPermissions(): void {
    if (this.manualPermissions.length === 0) {
      this.error = 'No permissions to submit';
      return;
    }

    if (!this.selectedOrganization) {
      this.error = 'No organization selected';
      return;
    }

    this.loading = true;
    this.error = null;

    // Convert manual permissions to CSV format
    const csvHeader = 'role_id,permission_name,endpoint_method,endpoint_path,is_required\n';
    const csvRows = this.manualPermissions.map(p =>
      `${p.role_id},${p.permission_name},${p.endpoint_method},${p.endpoint_path},${p.is_required}`
    ).join('\n');
    const csvContent = csvHeader + csvRows;

    // Create a virtual file for the API
    const organizationId = parseInt(this.selectedOrganization.organization_id);

    this.organizationService.uploadPermissionCSV(organizationId, new File([csvContent], 'manual-permissions.csv', { type: 'text/csv' })).subscribe({
      next: (result) => {
        this.uploadResult = result;
        this.loading = false;

        if (result.success) {
          this.success = `Successfully processed ${result.processed_rows} permission configurations!`;
          this.manualPermissions = [];
          this.loadCSVUploadHistory();
        } else {
          this.error = result.message;
        }
      },
      error: (error) => {
        this.error = 'Failed to submit permissions: ' + error.message;
        this.loading = false;
      }
    });
  }


}
