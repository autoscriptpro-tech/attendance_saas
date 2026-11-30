export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ScanStatus = "success" | "expired_member" | "inactive";
export type ScanType = "in" | "out";
export type UserRole = "super_admin" | "tenant_admin" | "tenant_staff";

export interface Tenant {
  id: string;
  name: string;
  admin_user_id: string | null;
  valid_until: string;
  enable_checkout: boolean;
  working_days: number[];
  holidays: string[];
  smtp_email?: string | null;
  smtp_app_password?: string | null;
  notify_members_before_expiry?: boolean;
  created_at: string;
}

export interface TenantWithAdminEmail extends Tenant {
  admin_email?: string | null;
}

export interface Member {
  id: string;
  tenant_id: string;
  reg_no: string;
  full_name: string;
  email?: string | null;
  phone: string | null;
  is_active: boolean;
  membership_valid_until: string | null;
  pass_token: string | null;
  photo_url?: string | null;
  created_at: string;
}

export interface AttendanceLogRow {
  id: string;
  tenant_id: string;
  member_id: string;
  scanned_at: string;
  scan_status: ScanStatus;
  scan_type?: ScanType;
  scanned_by_user_id?: string | null;
  scanned_by_email?: string | null;
}

export interface AttendanceLog extends AttendanceLogRow {
  members?: {
    full_name: string;
    reg_no: string;
    phone?: string | null;
  } | null;
}

export interface AuditLog {
  id: string;
  tenant_id: string | null;
  actor_user_id: string | null;
  actor_email: string;
  action: string;
  target: string | null;
  details: string | null;
  created_at: string;
}

export interface StaffUser {
  id: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}
