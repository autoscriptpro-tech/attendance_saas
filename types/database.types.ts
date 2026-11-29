export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ScanStatus = "success" | "expired_member" | "inactive";

export interface Tenant {
  id: string;
  name: string;
  admin_user_id: string | null;
  valid_until: string;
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
  phone: string | null;
  is_active: boolean;
  membership_valid_until: string | null;
  created_at: string;
}

export interface AttendanceLogRow {
  id: string;
  tenant_id: string;
  member_id: string;
  scanned_at: string;
  scan_status: ScanStatus;
}

export interface AttendanceLog extends AttendanceLogRow {
  members?: {
    full_name: string;
    reg_no: string;
    phone?: string | null;
  } | null;
}

export type Database = {
  public: {
    Tables: {
      tenants: {
        Row: Tenant;
        Insert: {
          id?: string;
          name: string;
          admin_user_id?: string | null;
          valid_until?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          admin_user_id?: string | null;
          valid_until?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      members: {
        Row: Member;
        Insert: {
          id?: string;
          tenant_id: string;
          reg_no: string;
          full_name: string;
          phone?: string | null;
          is_active?: boolean;
          membership_valid_until?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          reg_no?: string;
          full_name?: string;
          phone?: string | null;
          is_active?: boolean;
          membership_valid_until?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      attendance_logs: {
        Row: AttendanceLogRow;
        Insert: {
          id?: string;
          tenant_id: string;
          member_id: string;
          scanned_at?: string;
          scan_status?: ScanStatus;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          member_id?: string;
          scanned_at?: string;
          scan_status?: ScanStatus;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      scan_status: ScanStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
