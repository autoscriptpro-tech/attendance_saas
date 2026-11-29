-- ==============================================================
-- QR-Based Attendance SaaS - Neon PostgreSQL Schema
-- ==============================================================

-- 1. Users table (replaces Supabase auth.users)
create table if not exists public.users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password_hash text not null,
    role text not null default 'tenant_admin' check (role in ('super_admin', 'tenant_admin')),
    created_at timestamptz not null default now()
);

-- 2. Tenants table
create table if not exists public.tenants (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    admin_user_id uuid references public.users(id) on delete set null,
    valid_until timestamptz not null default (now() + interval '30 days'),
    created_at timestamptz not null default now()
);

-- 3. Members table
create table if not exists public.members (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id) on delete cascade,
    reg_no text not null,
    full_name text not null,
    phone text,
    is_active boolean not null default true,
    membership_valid_until timestamptz,
    created_at timestamptz not null default now(),
    unique(tenant_id, reg_no)
);

-- 4. Attendance Logs table
create table if not exists public.attendance_logs (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id) on delete cascade,
    member_id uuid not null references public.members(id) on delete cascade,
    scanned_at timestamptz not null default now(),
    scan_status text not null default 'success' check (scan_status in ('success', 'expired_member', 'inactive'))
);

-- 5. Indexes
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_tenants_admin on public.tenants(admin_user_id);
create index if not exists idx_members_tenant_reg on public.members(tenant_id, reg_no);
create index if not exists idx_attendance_logs_tenant_date on public.attendance_logs(tenant_id, scanned_at desc);
