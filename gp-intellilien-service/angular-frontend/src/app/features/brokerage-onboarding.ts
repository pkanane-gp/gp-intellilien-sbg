import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { StepsComponent } from '../shared/components/steps/steps.component';
import { StepDirective } from '../shared/components/steps/step.directive';
import { RolePermissionsDrawerComponent } from '../shared/components/role-permissions-drawer/role-permissions-drawer.component';
import { OrganizationService } from '../shared/services/organization.service';
import { UserService } from '../shared/services/user.service';
import { ToastService } from '../shared/services/toast.service';

import { CreateOrganizationRequest } from '../shared/types/database.types';

@Component({
  selector: 'app-brokerage-onboarding',
  imports: [CommonModule, ReactiveFormsModule, StepsComponent, StepDirective, RolePermissionsDrawerComponent],
  templateUrl: './brokerage-onboarding.html',
  styleUrl: './brokerage-onboarding.css',
})
export class BrokerageOnboardingComponent implements OnInit {
  currentStep = 0;
  generalInfoForm!: FormGroup;
  contactLocationForm!: FormGroup;
  rbacSetupForm!: FormGroup;
  configurationForm!: FormGroup;
  stepTitles: string[] = ['General Info', 'Contact & Location', 'RBAC Setup', 'Configuration'];

  // Store for easy access in template
  formSteps!: FormGroup[];

  // UI state
  loading = false;
  error: string | null = null;
  success: string | null = null;

  // Role permissions drawer state
  showRolePermissionsDrawer = false;
  selectedRoleName = '';

  constructor(
    private fb: FormBuilder,
    private organizationService: OrganizationService,
    private userService: UserService,
    private toastService: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Step 1: General Info - Basic organization details
    this.generalInfoForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]], // Organization name
      description: [''], // Optional organization description
      license_number: [''],
      regulatory_id: [''],
      clearing_firm: ['']
    });

    // Step 2: Contact & Location - Address and contact information
    this.contactLocationForm = this.fb.group({
      contact_info: [''], // Primary contact details
      address: [''],
      city: [''],
      state: [''],
      country: ['', Validators.required]
    });

    // Step 3: RBAC Setup - Role and permission configuration
    this.rbacSetupForm = this.fb.group({
      default_user_role: ['User', Validators.required], // Default role for new users
      enable_custom_permissions: [false], // Allow organization-specific permission overrides
      admin_email: ['', [Validators.email]], // Initial admin user email
      admin_name: [''] // Initial admin user name
    });

    // Step 4: Configuration - System settings and preferences
    this.configurationForm = this.fb.group({
      subscription_tier: ['basic', Validators.required],
      timezone: ['UTC', Validators.required],
      date_format: ['YYYY-MM-DD', Validators.required],
      enable_notifications: [true],
      enable_audit_logs: [true]
    });

    this.formSteps = [this.generalInfoForm, this.contactLocationForm, this.rbacSetupForm, this.configurationForm];
  }

  get currentFormGroup(): FormGroup {
    return this.formSteps[this.currentStep];
  }

  nextStep(): void {
    if (this.currentFormGroup.valid) {
      if (this.currentStep < this.formSteps.length - 1) {
        this.currentStep++;
      }
    } else {
      this.currentFormGroup.markAllAsTouched();
      console.error('Current step form is invalid');
    }
  }

  prevStep(): void {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  // Helper method to check if all forms are valid
  allFormsValid(): boolean {
    return this.generalInfoForm.valid &&
           this.contactLocationForm.valid &&
           this.rbacSetupForm.valid &&
           this.configurationForm.valid;
  }

  onSubmit(): void {
    // Validate all forms before final submission
    if (this.allFormsValid()) {
      this.loading = true;
      this.error = null;
      this.success = null;

      // Combine all form data
      const generalInfo = this.generalInfoForm.value;
      const contactLocation = this.contactLocationForm.value;
      const rbacSetup = this.rbacSetupForm.value; // TODO: Use for creating initial admin user
      const configuration = this.configurationForm.value;

      // Create organization request matching our API schema
      // Only include fields that have values to avoid sending null
      const organizationData: CreateOrganizationRequest = {
        name: generalInfo.name,
        organization_type: 'brokerage',
        country: contactLocation.country || 'United States', // Required for brokerage
        subscription_tier: configuration.subscription_tier || 'basic'
      };

      // ATOMIC CREATION: Include admin details in the same request for atomicity
      if (rbacSetup.admin_email && rbacSetup.admin_email.trim()) {
        organizationData.admin_email = rbacSetup.admin_email.trim();
        organizationData.admin_full_name = rbacSetup.admin_name?.trim() || 'Administrator';
      }

      // Only add optional fields if they have values
      if (generalInfo.description && generalInfo.description.trim()) {
        organizationData.description = generalInfo.description.trim();
      }
      if (generalInfo.license_number && generalInfo.license_number.trim()) {
        organizationData.license_number = generalInfo.license_number.trim();
      }
      if (generalInfo.regulatory_id && generalInfo.regulatory_id.trim()) {
        organizationData.regulatory_id = generalInfo.regulatory_id.trim();
      }
      if (generalInfo.clearing_firm && generalInfo.clearing_firm.trim()) {
        organizationData.clearing_firm = generalInfo.clearing_firm.trim();
      }
      if (contactLocation.contact_info && contactLocation.contact_info.trim()) {
        organizationData.contact_info = contactLocation.contact_info.trim();
      }
      if (contactLocation.address && contactLocation.address.trim()) {
        organizationData.address = contactLocation.address.trim();
      }
      if (contactLocation.city && contactLocation.city.trim()) {
        organizationData.city = contactLocation.city.trim();
      }
      if (contactLocation.state && contactLocation.state.trim()) {
        organizationData.state = contactLocation.state.trim();
      }

      console.log('Creating brokerage organization:', organizationData);

      this.organizationService.createOrganization(organizationData).subscribe({
        next: (response) => {
          console.log('API Response:', response); // Debug log to see actual response structure
          this.loading = false;

          // The API returns the organization object with 'name' field, not 'organization_name'
          const orgName = response.organization?.organization_name || response.organization?.name || generalInfo.name || 'New Organization';
          const organizationId = response.organization?.organization_id || response.organization_id;

          // Check if admin was created atomically
          if (response.organization?.admin_user_created) {
            const adminEmail = response.organization.admin_user_email;
            const invitationSent = response.organization.invitation_sent;
            
            this.success = `Brokerage "${orgName}" and admin user created successfully! Invitation email sent to: ${adminEmail}`;

            // Show success toast
            this.toastService.success(
              `Brokerage "${orgName}" has been created with admin user. Invitation email sent to ${adminEmail}. Check Mailpit at http://localhost:54324 to see the invitation.`,
              'Brokerage & Admin Created Successfully'
            );
          } else {
            // No admin was requested, just show organization success
            this.success = `Brokerage "${orgName}" created successfully!`;

            // Show success toast
            this.toastService.success(
              `Brokerage "${orgName}" has been created and is ready for use.`,
              'Brokerage Created Successfully'
            );
          }

          // Navigate back to organizations list after a short delay
          setTimeout(() => {
            this.router.navigate(['/organizations']);
          }, 3000);
        },
        error: (error) => {
          this.loading = false;
          console.error('Brokerage creation error:', error);

          // Extract detailed error information
          let errorMessage = 'Unknown error';
          if (error.error) {
            if (error.error.validation_errors) {
              // Handle validation errors
              const validationErrors = error.error.validation_errors
                .map((err: { field: string; message: string }) => `${err.field}: ${err.message}`)
                .join(', ');
              errorMessage = `Validation failed: ${validationErrors}`;
            } else if (error.error.error) {
              errorMessage = error.error.error;
            } else if (typeof error.error === 'string') {
              errorMessage = error.error;
            }
          } else if (error.message) {
            errorMessage = error.message;
          }

          this.error = `Failed to create brokerage: ${errorMessage}`;

          // Show error toast
          this.toastService.error(
            errorMessage,
            'Failed to Create Brokerage'
          );

          console.error('Detailed error:', { error, organizationData });
        }
      });
    } else {
      console.error('One or more steps are invalid. Please review your entries.');
      this.error = 'Please complete all required fields before submitting.';

      // Mark all invalid forms as touched to show validation errors
      this.formSteps.forEach(form => {
        if (!form.valid) {
          form.markAllAsTouched();
        }
      });

      // Navigate to first invalid step
      for (let i = 0; i < this.formSteps.length; i++) {
        if (!this.formSteps[i].valid) {
          this.currentStep = i;
          break;
        }
      }
    }
  }

  // Role permissions drawer methods
  viewRolePermissions(roleName: string): void {
    this.selectedRoleName = roleName;
    this.showRolePermissionsDrawer = true;
  }

  closeRolePermissionsDrawer(): void {
    this.showRolePermissionsDrawer = false;
    this.selectedRoleName = '';
  }

  // Clear success/error messages
  clearMessages(): void {
    this.success = null;
    this.error = null;
  }
}
