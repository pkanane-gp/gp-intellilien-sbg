/**
 * Database Schema Types
 * 
 * These types define the exact structure of our database tables
 * to prevent field mapping mismatches between API and frontend.
 */

// Base database entity with common fields
export interface BaseEntity {
  created_at: string;
  updated_at: string;
}

// Organization type enum
export type OrganizationType = 'master' | 'brokerage';

// Organizations table structure
export interface DatabaseOrganization extends BaseEntity {
  organization_id: string; // UUID primary key
  name: string;
  description: string | null;
  organization_type: OrganizationType;
  is_master: boolean;
  is_active: boolean;

  // Brokerage-specific fields (nullable for master orgs)
  firm_code: string | null;
  license_number: string | null;
  regulatory_id: string | null;
  clearing_firm: string | null;
  contact_info: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  subscription_tier: string | null;
}

// Roles table structure  
export interface DatabaseRole extends BaseEntity {
  role_id: number; // Serial primary key
  name: string;
  description: string | null;
  is_system_role: boolean;
}

// User profiles table structure
export interface DatabaseUserProfile extends BaseEntity {
  user_id: string; // UUID, references auth.users
  organization_id: string; // UUID, references organizations
  role_id: number; // References roles
  full_name: string;
  is_active: boolean;
}

// Permissions table structure
export interface DatabasePermission extends BaseEntity {
  permission_id: number; // Serial primary key
  name: string;
  resource: string;
  action: string;
  description: string | null;
  is_active: boolean;
}

// Role permissions table structure (junction table)
export interface DatabaseRolePermission extends BaseEntity {
  role_permission_id: number; // Serial primary key
  role_id: number; // References roles
  permission_id: number; // References permissions
  is_active: boolean;
}

// Permission routes table structure
export interface DatabasePermissionRoute extends BaseEntity {
  route_id: number; // Serial primary key
  permission_id: number; // References permissions
  method: string; // HTTP method (GET, POST, PUT, DELETE)
  path_pattern: string; // API path pattern
  resource: string;
  is_active: boolean;
}

// CSV upload history table structure
export interface DatabaseCSVUploadHistory extends BaseEntity {
  upload_id: number; // Serial primary key
  organization_id: string; // UUID, references organizations
  uploaded_by: string; // UUID, references auth.users
  filename: string;
  total_rows: number;
  successful_rows: number;
  failed_rows: number;
  status: 'pending' | 'completed' | 'failed';
  error_details: string | null;
}

// Supabase auth.users table structure (read-only)
export interface DatabaseAuthUser {
  id: string; // UUID
  email: string;
  created_at: string;
  updated_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
}

/**
 * API Response Types
 * 
 * These types define what the API should return to the frontend
 */

// Organization as returned by API (transformed from DatabaseOrganization)
export interface Organization {
  organization_id: string;
  organization_name: string; // Mapped from 'name'
  description: string | null;
  organization_type: OrganizationType;
  is_master: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;

  // Brokerage-specific fields
  firm_code: string | null;
  license_number: string | null;
  regulatory_id: string | null;
  clearing_firm: string | null;
  contact_info: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  subscription_tier: string | null;

  // Legacy properties for backward compatibility
  id?: number;
  name?: string;
  settings?: any;
}

// User profile as returned by API
export interface UserProfile {
  user_id: string;
  organization_id: string;
  organization_name: string;
  role_id: number;
  role_name: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Role as returned by API
export interface Role {
  role_id: number;
  name: string;
  description: string | null;
  is_system_role: boolean;
  created_at: string;
  updated_at: string;
}

// Permission as returned by API
export interface Permission {
  permission_id: number;
  name: string;
  resource: string;
  action: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Permission route as returned by API
export interface PermissionRoute {
  route_id: number;
  permission_id: number;
  method: string;
  path_pattern: string;
  resource: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * API Request Types
 */

export interface CreateOrganizationRequest {
  name: string;
  description?: string;
  organization_type: OrganizationType;
  is_active?: boolean;

  // Brokerage-specific fields (these exist in DB)
  license_number?: string;
  regulatory_id?: string;
  clearing_firm?: string;
  contact_info?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string; // Required for brokerage type
  subscription_tier?: string;

  // Admin user fields for atomic creation
  admin_email?: string;
  admin_full_name?: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  description?: string;
  is_active?: boolean;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  full_name: string;
  organization_id: string;
  role_id: number;
}

/**
 * Standard API Response Wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
}

export interface ApiListResponse<T> extends ApiResponse<T[]> {
  count: number;
}
