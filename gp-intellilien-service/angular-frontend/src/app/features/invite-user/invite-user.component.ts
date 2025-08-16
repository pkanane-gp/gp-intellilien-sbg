import { Component, OnInit, resource, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService, InviteUserRequest, Role } from '../../shared/services/user.service';
import { OrganizationService } from '../../shared/services/organization.service';
import { AuthService } from '../../shared/services/auth/auth.service';
import { ToastService } from '../../shared/services/toast.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { Organization } from '../../shared/types/database.types';

@Component({
  selector: 'app-invite-user',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LoadingSpinnerComponent],
  templateUrl: './invite-user.component.html',
  styleUrls: ['./invite-user.component.css']
})
export class InviteUserComponent implements OnInit {
  // Form
  inviteForm: FormGroup;
  
  // Loading states
  isSubmitting = false;
  
  // Messages
  success: string | null = null;
  error: string | null = null;

  // Current user for permissions
  currentUser: unknown = null;

  // Resources using proper Angular Resource API
  rolesResource = resource({
    loader: () => {
      console.log('🔄 Loading roles');
      return this.userService.getRoles().toPromise()
        .then(response => {
          console.log('📋 Roles response:', response);
          if (response?.success) {
            return response.roles;
          }
          throw new Error('Failed to load roles: Invalid response');
        })
        .catch(error => {
          console.error('❌ Error loading roles:', error);
          throw new Error(`Failed to load roles: ${error.message || 'Unknown error'}`);
        });
    }
  });

  organizationsResource = resource({
    loader: () => {
      console.log('🔄 Loading organizations');
      return this.organizationService.getOrganizations().toPromise()
        .then(organizations => {
          console.log('🏢 Organizations response:', organizations);
          if (organizations && Array.isArray(organizations)) {
            return organizations;
          }
          throw new Error('Failed to load organizations: Invalid response');
        })
        .catch(error => {
          console.error('❌ Error loading organizations:', error);
          throw new Error(`Failed to load organizations: ${error.message || 'Unknown error'}`);
        });
    }
  });

  // Computed values
  roles = computed(() => {
    const roles = this.rolesResource.value() || [];
    console.log('📋 Computed roles:', roles);
    if (roles.length > 0) {
      console.log('📋 First role structure:', roles[0]);
    }
    return roles;
  });
  
  organizations = computed(() => {
    const orgs = this.organizationsResource.value() || [];
    console.log('🏢 Computed organizations:', orgs);
    if (orgs.length > 0) {
      console.log('🏢 First org structure:', orgs[0]);
    }
    return orgs;
  });

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private organizationService: OrganizationService,
    private authService: AuthService,
    private toastService: ToastService,
    private router: Router
  ) {
    this.inviteForm = this.fb.group({
      organization_id: ['', [Validators.required]],
      full_name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      role_id: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (!this.currentUser) {
      console.error('❌ No current user found, redirecting to login');
      this.router.navigate(['/login']);
      return;
    }
    console.log('✅ Current user:', this.currentUser);
    
    // Debug loaded data
    setTimeout(() => {
      console.log('🏢 Organizations loaded:', this.organizations());
      console.log('📋 Roles loaded:', this.roles());
    }, 2000);
  }

  onSubmit(): void {
    console.log('📝 Form submission attempted');
    console.log('📝 Form valid:', this.inviteForm.valid);
    console.log('📝 Form value:', this.inviteForm.value);
    console.log('📝 Form errors:', this.inviteForm.errors);
    
    // Check individual field errors
    Object.keys(this.inviteForm.controls).forEach(key => {
      const control = this.inviteForm.get(key);
      if (control && control.errors) {
        console.log(`❌ Field ${key} errors:`, control.errors);
      }
    });
    
    if (this.inviteForm.invalid) {
      console.log('❌ Form is invalid, marking all fields as touched');
      this.inviteForm.markAllAsTouched();
      this.error = 'Please fill in all required fields correctly.';
      return;
    }

    this.isSubmitting = true;
    this.clearMessages();

    const formData = this.inviteForm.value;
    
    // Debug the raw form data
    console.log('📝 Raw form data:', formData);
    console.log('📝 organization_id type:', typeof formData.organization_id, 'value:', formData.organization_id);
    console.log('📝 role_id type:', typeof formData.role_id, 'value:', formData.role_id);
    console.log('📝 full_name:', formData.full_name);
    console.log('📝 email:', formData.email);
    
    // Validate the data before sending
    if (!formData.organization_id || formData.organization_id === 'null' || formData.organization_id === '') {
      this.error = 'Please select a valid organization.';
      this.isSubmitting = false;
      return;
    }

    if (!formData.role_id || formData.role_id === '' || formData.role_id === 'null') {
      this.error = 'Please select a valid role.';
      this.isSubmitting = false;
      return;
    }

    const roleIdNumber = parseInt(formData.role_id, 10);
    if (isNaN(roleIdNumber) || roleIdNumber <= 0) {
      this.error = 'Please select a valid role.';
      this.isSubmitting = false;
      return;
    }

    const inviteData: InviteUserRequest = {
      email: formData.email?.trim(),
      full_name: formData.full_name?.trim(),
      organization_id: formData.organization_id,
      role_id: roleIdNumber
    };

    console.log('🔄 Processed invite data:', inviteData);
    console.log('🔄 role_id after parseInt:', inviteData.role_id, 'type:', typeof inviteData.role_id);

    this.userService.inviteUser(inviteData).subscribe({
      next: (response) => {
        console.log('✅ User invited successfully:', response);
        this.isSubmitting = false;

        const selectedOrg = this.organizations().find(org => org.organization_id === formData.organization_id);
        const orgName = selectedOrg?.organization_name || 'selected organization';

        this.success = `Invitation sent successfully to ${inviteData.email} for ${orgName}`;

        this.toastService.success(
          `Invitation sent to ${inviteData.email} for ${orgName}`,
          'User Invited Successfully'
        );

        // Reset form after successful submission
        this.inviteForm.reset();

        // Navigate back to users page after a short delay
        setTimeout(() => {
          this.router.navigate(['/users']);
        }, 2000);
      },
      error: (error) => {
        console.error('❌ Failed to send invitation:', error);
        this.isSubmitting = false;

        const errorMessage = error.error?.error || 'Failed to send invitation. Please try again.';
        this.error = errorMessage;

        this.toastService.error(
          errorMessage,
          'Invitation Failed'
        );
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/users']);
  }

  clearMessages(): void {
    this.success = null;
    this.error = null;
  }

  // Get organization display name
  getOrganizationDisplayName(org: any): string {
    return org.organization_name + (org.is_master ? ' (Master)' : '');
  }

  // Get role display name
  getRoleDisplayName(role: unknown): string {
    return role.name + (role.description ? ` - ${role.description}` : '');
  }
}