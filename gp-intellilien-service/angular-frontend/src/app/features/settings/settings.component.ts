import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { SettingsService, Role, SettingCategory, SettingDefinition, SystemSetting } from '../../shared/services/settings.service';
import { SecuritySettingsComponent } from './security-settings/security-settings.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule, SecuritySettingsComponent],
  providers: [SettingsService],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  // Tab management
  activeTab = 0;

  // Role management
  roles: Role[] = [];
  filteredRoles: Role[] = [];
  selectedRole: Role | null = null;
  showCreateRoleForm = false;
  showEditRoleForm = false;
  loading = false;
  error: string | null = null;
  success: string | null = null;
  searchTerm = '';

  // System settings
  settingCategories: SettingCategory[] = [];
  systemSettings: SystemSetting[] = [];
  settingsLoading = false;
  selectedCategory: SettingCategory | null = null;
  settingValues: { [key: number]: any } = {};

  // Forms
  createRoleForm: FormGroup;
  editRoleForm: FormGroup;

  constructor(
    private settingsService: SettingsService,
    private formBuilder: FormBuilder
  ) {
    this.createRoleForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', Validators.required],
      isSystemRole: [false]
    });

    this.editRoleForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', Validators.required],
      isSystemRole: [false]
    });
  }

  ngOnInit(): void {
    this.loadRoles();
    this.loadSettingCategories();
  }

  // Tab management
  selectTab(tabIndex: number): void {
    this.activeTab = tabIndex;
    this.clearMessages();

    // Load system settings when switching to system settings tab
    if (tabIndex === 1) {
      this.loadSystemSettings();
    }
  }

  // Role management methods
  loadRoles(): void {
    this.loading = true;
    this.settingsService.getRoles().subscribe({
      next: (roles) => {
        this.roles = roles;
        this.filteredRoles = roles;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load roles: ' + error.message;
        this.loading = false;
      }
    });
  }

  onSearchRoles(): void {
    if (!this.searchTerm.trim()) {
      this.filteredRoles = this.roles;
    } else {
      this.filteredRoles = this.roles.filter(role =>
        role.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        role.description.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
  }

  openCreateRoleForm(): void {
    this.showCreateRoleForm = true;
    this.clearMessages();
    this.createRoleForm.reset({
      name: '',
      description: '',
      isSystemRole: false
    });
  }

  closeCreateRoleForm(): void {
    this.showCreateRoleForm = false;
    this.createRoleForm.reset();
    this.clearMessages();
  }

  onCreateRole(): void {
    if (this.createRoleForm.valid) {
      this.loading = true;
      this.error = null;

      const formValue = this.createRoleForm.value;
      const roleData = {
        name: formValue.name,
        description: formValue.description,
        is_system_role: formValue.isSystemRole
      };

      this.settingsService.createRole(roleData).subscribe({
        next: (result) => {
          this.success = 'Role created successfully!';
          this.loading = false;
          this.closeCreateRoleForm();
          this.loadRoles();
        },
        error: (error) => {
          this.error = 'Failed to create role: ' + error.message;
          this.loading = false;
        }
      });
    }
  }

  openEditRoleForm(role: Role): void {
    this.selectedRole = role;
    this.showEditRoleForm = true;
    this.clearMessages();
    this.editRoleForm.patchValue({
      name: role.name,
      description: role.description,
      isSystemRole: role.is_system_role
    });
  }

  closeEditRoleForm(): void {
    this.showEditRoleForm = false;
    this.selectedRole = null;
    this.editRoleForm.reset();
    this.clearMessages();
  }

  onUpdateRole(): void {
    if (this.editRoleForm.valid && this.selectedRole) {
      this.loading = true;
      this.error = null;

      const formValue = this.editRoleForm.value;
      const roleData = {
        name: formValue.name,
        description: formValue.description,
        is_system_role: formValue.isSystemRole
      };

      this.settingsService.updateRole(this.selectedRole.role_id, roleData).subscribe({
        next: (result) => {
          this.success = 'Role updated successfully!';
          this.loading = false;
          this.closeEditRoleForm();
          this.loadRoles();
        },
        error: (error) => {
          this.error = 'Failed to update role: ' + error.message;
          this.loading = false;
        }
      });
    }
  }

  deleteRole(role: Role): void {
    if (role.is_system_role) {
      this.error = 'Cannot delete system roles';
      return;
    }

    if (confirm(`Are you sure you want to delete the role "${role.name}"? This action cannot be undone.`)) {
      this.loading = true;
      this.error = null;

      this.settingsService.deleteRole(role.role_id).subscribe({
        next: (result) => {
          this.success = 'Role deleted successfully!';
          this.loading = false;
          this.loadRoles();
        },
        error: (error) => {
          this.error = 'Failed to delete role: ' + error.message;
          this.loading = false;
        }
      });
    }
  }

  // Utility methods
  clearMessages(): void {
    this.error = null;
    this.success = null;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  trackByRole(index: number, role: Role): string {
    return role.role_id;
  }

  // Settings management methods
  loadSettingCategories(): void {
    this.settingsLoading = true;
    this.settingsService.getSettingCategories().subscribe({
      next: (categories) => {
        this.settingCategories = categories;
        this.settingsLoading = false;
        // Select first category by default
        if (categories.length > 0) {
          this.selectedCategory = categories[0];
        }
      },
      error: (error) => {
        this.error = 'Failed to load setting categories: ' + error.message;
        this.settingsLoading = false;
      }
    });
  }

  loadSystemSettings(): void {
    this.settingsLoading = true;
    this.settingsService.getSystemSettings().subscribe({
      next: (settings) => {
        this.systemSettings = settings;
        this.settingsLoading = false;
        // Initialize setting values
        this.initializeSettingValues();
      },
      error: (error) => {
        this.error = 'Failed to load system settings: ' + error.message;
        this.settingsLoading = false;
      }
    });
  }

  initializeSettingValues(): void {
    // Initialize values with defaults or current system values
    this.settingCategories.forEach(category => {
      category.setting_definitions.forEach(setting => {
        const systemSetting = this.systemSettings.find(s => s.setting_id === setting.setting_id);
        if (systemSetting) {
          this.settingValues[setting.setting_id] = this.parseSettingValue(setting, systemSetting.value);
        } else {
          this.settingValues[setting.setting_id] = this.parseSettingValue(setting, setting.default_value);
        }
      });
    });
  }

  parseSettingValue(setting: SettingDefinition, value: string): any {
    switch (setting.data_type) {
      case 'boolean':
        return value === 'true';
      case 'number':
        return parseFloat(value) || 0;
      case 'json':
        try {
          return JSON.parse(value);
        } catch {
          return {};
        }
      default:
        return value;
    }
  }

  formatSettingValue(setting: SettingDefinition, value: any): string {
    switch (setting.data_type) {
      case 'boolean':
        return value ? 'true' : 'false';
      case 'number':
        return value.toString();
      case 'json':
        return JSON.stringify(value);
      default:
        return value.toString();
    }
  }

  selectCategory(category: SettingCategory): void {
    this.selectedCategory = category;
    this.clearMessages();
  }

  updateSetting(setting: SettingDefinition): void {
    const value = this.settingValues[setting.setting_id];
    const formattedValue = this.formatSettingValue(setting, value);

    this.settingsLoading = true;
    this.error = null;

    this.settingsService.updateSystemSetting({
      setting_id: setting.setting_id,
      value: formattedValue
    }).subscribe({
      next: () => {
        this.success = `Setting "${setting.name}" updated successfully!`;
        this.settingsLoading = false;
        // Update the system settings array
        const existingIndex = this.systemSettings.findIndex(s => s.setting_id === setting.setting_id);
        if (existingIndex >= 0) {
          this.systemSettings[existingIndex].value = formattedValue;
        } else {
          this.systemSettings.push({
            setting_id: setting.setting_id,
            value: formattedValue
          });
        }
      },
      error: (error) => {
        this.error = 'Failed to update setting: ' + error.message;
        this.settingsLoading = false;
      }
    });
  }

  resetToDefault(setting: SettingDefinition): void {
    this.settingValues[setting.setting_id] = this.parseSettingValue(setting, setting.default_value);
    this.updateSetting(setting);
  }

  trackByCategory(index: number, category: SettingCategory): number {
    return category.category_id;
  }

  trackBySetting(index: number, setting: SettingDefinition): number {
    return setting.setting_id;
  }
}
