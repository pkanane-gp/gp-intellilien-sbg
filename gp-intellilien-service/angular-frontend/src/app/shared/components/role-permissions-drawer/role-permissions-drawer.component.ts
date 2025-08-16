import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RolesService, Permission } from '../../services/roles.service';

export interface RolePermission {
  permission_id: number;
  name: string;
  description: string;
  resource: string;
  action: string;
  category?: string;
}

@Component({
  selector: 'app-role-permissions-drawer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './role-permissions-drawer.component.html',
  styleUrls: ['./role-permissions-drawer.component.css']
})
export class RolePermissionsDrawerComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() roleName = '';
  @Output() closeDrawer = new EventEmitter<void>();

  permissions: RolePermission[] = [];
  loading = false;
  error: string | null = null;
  
  // Categorized permissions for better display
  categorizedPermissions: { [category: string]: RolePermission[] } = {};

  constructor(private rolesService: RolesService) {}

  ngOnInit(): void {
    // Load permissions when component initializes
    if (this.isOpen && this.roleName) {
      this.loadRolePermissions();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Load permissions when drawer opens or role changes
    if ((changes['isOpen'] && this.isOpen) || (changes['roleName'] && this.roleName)) {
      this.loadRolePermissions();
    }
  }

  loadRolePermissions(): void {
    if (!this.roleName) return;

    this.loading = true;
    this.error = null;

    // For now, we'll simulate the permissions based on role
    // In a real implementation, you'd call the API to get role-specific permissions
    this.simulateRolePermissions();
  }

  private simulateRolePermissions(): void {
    // Simulate API call delay
    setTimeout(() => {
      this.permissions = this.getPermissionsForRole(this.roleName);
      this.categorizePermissions();
      this.loading = false;
    }, 500);
  }

  private getPermissionsForRole(roleName: string): RolePermission[] {
    const allPermissions: RolePermission[] = [
      // Organization permissions
      { permission_id: 1, name: 'organization:create', description: 'Create new organizations', resource: 'organization', action: 'create', category: 'Organization Management' },
      { permission_id: 2, name: 'organization:read', description: 'View organization details', resource: 'organization', action: 'read', category: 'Organization Management' },
      { permission_id: 3, name: 'organization:update', description: 'Update organization information', resource: 'organization', action: 'update', category: 'Organization Management' },
      { permission_id: 4, name: 'organization:delete', description: 'Delete organizations', resource: 'organization', action: 'delete', category: 'Organization Management' },
      
      // Role permissions
      { permission_id: 5, name: 'role:create', description: 'Create new roles', resource: 'role', action: 'create', category: 'Role Management' },
      { permission_id: 6, name: 'role:read', description: 'View role information', resource: 'role', action: 'read', category: 'Role Management' },
      { permission_id: 7, name: 'role:update', description: 'Update role details', resource: 'role', action: 'update', category: 'Role Management' },
      { permission_id: 8, name: 'role:delete', description: 'Delete roles', resource: 'role', action: 'delete', category: 'Role Management' },
      
      // User permissions
      { permission_id: 9, name: 'user:create', description: 'Create new users', resource: 'user', action: 'create', category: 'User Management' },
      { permission_id: 10, name: 'user:read', description: 'View user profiles', resource: 'user', action: 'read', category: 'User Management' },
      { permission_id: 11, name: 'user:update', description: 'Update user information', resource: 'user', action: 'update', category: 'User Management' },
      { permission_id: 12, name: 'user:delete', description: 'Delete users', resource: 'user', action: 'delete', category: 'User Management' },
      
      // Permission management
      { permission_id: 13, name: 'permission:read', description: 'View available permissions', resource: 'permission', action: 'read', category: 'Permission Management' },
      { permission_id: 14, name: 'role_permission:assign', description: 'Assign permissions to roles', resource: 'role_permission', action: 'assign', category: 'Permission Management' },
      { permission_id: 15, name: 'role_permission:revoke', description: 'Remove permissions from roles', resource: 'role_permission', action: 'revoke', category: 'Permission Management' },
      
      // Account permissions
      { permission_id: 16, name: 'account:create', description: 'Create new accounts', resource: 'account', action: 'create', category: 'Account Management' },
      { permission_id: 17, name: 'account:read', description: 'View account details', resource: 'account', action: 'read', category: 'Account Management' },
      { permission_id: 18, name: 'account:update', description: 'Update account information', resource: 'account', action: 'update', category: 'Account Management' },
      { permission_id: 19, name: 'account:delete', description: 'Delete accounts', resource: 'account', action: 'delete', category: 'Account Management' },
      
      // Client permissions
      { permission_id: 20, name: 'client:create', description: 'Create new clients', resource: 'client', action: 'create', category: 'Client Management' },
      { permission_id: 21, name: 'client:read', description: 'View client information', resource: 'client', action: 'read', category: 'Client Management' },
      { permission_id: 22, name: 'client:update', description: 'Update client details', resource: 'client', action: 'update', category: 'Client Management' },
      { permission_id: 23, name: 'client:delete', description: 'Delete clients', resource: 'client', action: 'delete', category: 'Client Management' }
    ];

    // Filter permissions based on role
    switch (roleName.toLowerCase()) {
      case 'superadmin':
        return allPermissions; // Superadmin gets all permissions
      
      case 'admin':
        return allPermissions.filter(p => 
          !p.name.includes('organization:create') && 
          !p.name.includes('organization:delete')
        ); // Admin gets most permissions except org creation/deletion
      
      case 'manager':
        return allPermissions.filter(p => 
          p.category === 'User Management' || 
          p.category === 'Account Management' || 
          p.category === 'Client Management' ||
          (p.category === 'Role Management' && p.action === 'read') ||
          (p.category === 'Organization Management' && p.action === 'read')
        ); // Manager gets user, account, client management + read-only for others
      
      case 'user':
        return allPermissions.filter(p => 
          p.action === 'read' || 
          (p.category === 'Account Management' && p.action === 'update') ||
          (p.category === 'Client Management' && ['create', 'update'].includes(p.action))
        ); // User gets mostly read permissions + limited account/client actions
      
      default:
        return [];
    }
  }

  private categorizePermissions(): void {
    this.categorizedPermissions = {};
    
    this.permissions.forEach(permission => {
      const category = permission.category || 'Other';
      if (!this.categorizedPermissions[category]) {
        this.categorizedPermissions[category] = [];
      }
      this.categorizedPermissions[category].push(permission);
    });
  }

  getCategories(): string[] {
    return Object.keys(this.categorizedPermissions).sort();
  }

  onClose(): void {
    this.closeDrawer.emit();
  }

  onOverlayClick(event: Event): void {
    // Close drawer when clicking on overlay (outside the drawer content)
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  getRoleDescription(): string {
    switch (this.roleName.toLowerCase()) {
      case 'superadmin':
        return 'Full system access with all permissions. Can manage organizations, users, roles, and system settings.';
      case 'admin':
        return 'Organization administrator with comprehensive access to manage users, roles, accounts, and clients within their organization.';
      case 'manager':
        return 'Department manager with permissions to manage users, accounts, and clients. Limited administrative access.';
      case 'user':
        return 'Standard user with basic access permissions. Can view most information and manage their own accounts and clients.';
      default:
        return 'Role-specific permissions and access levels.';
    }
  }

  getPermissionCount(): number {
    return this.permissions.length;
  }
}
