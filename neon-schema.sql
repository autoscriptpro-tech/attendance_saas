-- ==============================================================
-- QR-Based Attendance SaaS - Neon PostgreSQL Schema
-- ==============================================================

-- 1. Users table (replaces Supabase auth.users)
create table if not exists public.users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password_hash text not null,
    role text not null default 'tenant_admin',
    tenant_id uuid,
    created_at timestamptz not null default now()
);

alter table public.users add column if not exists tenant_id uuid;
alter table public.users add column if not exists is_active boolean not null default true;
alter table public.users drop constraint if exists users_role_check;
alter table public.users add constraint users_role_check check (role in ('super_admin', 'tenant_admin', 'tenant_staff'));

-- 2. Tenants table
create table if not exists public.tenants (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    admin_user_id uuid references public.users(id) on delete set null,
    valid_until timestamptz not null default (now() + interval '30 days'),
    enable_checkout boolean not null default false,
    working_days integer[] not null default '{1,2,3,4,5,6}'::integer[],
    holidays text[] not null default '{}'::text[],
    created_at timestamptz not null default now()
);

alter table public.tenants add column if not exists enable_checkout boolean not null default false;
alter table public.tenants add column if not exists working_days integer[] not null default '{1,2,3,4,5,6}'::integer[];
alter table public.tenants add column if not exists holidays text[] not null default '{}'::text[];
alter table public.tenants add column if not exists smtp_email text;
alter table public.tenants add column if not exists smtp_app_password text;
alter table public.tenants add column if not exists notify_members_before_expiry boolean not null default true;

-- 3. Members table
create table if not exists public.members (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id) on delete cascade,
    reg_no text not null,
    full_name text not null,
    phone text,
    is_active boolean not null default true,
    membership_valid_until timestamptz,
    pass_token text unique default gen_random_uuid()::text,
    created_at timestamptz not null default now(),
    unique(tenant_id, reg_no)
);

alter table public.members add column if not exists pass_token text;
alter table public.members add column if not exists email text;
alter table public.members add column if not exists photo_url text;
update public.members set pass_token = gen_random_uuid()::text where pass_token is null;
create unique index if not exists idx_members_pass_token on public.members(pass_token);

-- 4. Attendance Logs table
create table if not exists public.attendance_logs (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id) on delete cascade,
    member_id uuid not null references public.members(id) on delete cascade,
    scanned_at timestamptz not null default now(),
    scan_status text not null default 'success' check (scan_status in ('success', 'expired_member', 'inactive')),
    scan_type text not null default 'in' check (scan_type in ('in', 'out'))
);

alter table public.attendance_logs add column if not exists scan_type text not null default 'in';
alter table public.attendance_logs add column if not exists scanned_by_user_id uuid;
alter table public.attendance_logs add column if not exists scanned_by_email text;

-- 5. Audit Logs table
create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid references public.tenants(id) on delete cascade,
    actor_user_id uuid,
    actor_email text not null,
    action text not null,
    target text,
    details text,
    created_at timestamptz not null default now()
);

-- 6. Indexes
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_users_tenant on public.users(tenant_id);
create index if not exists idx_tenants_admin on public.tenants(admin_user_id);
create index if not exists idx_members_tenant_reg on public.members(tenant_id, reg_no);
create index if not exists idx_attendance_logs_tenant_date on public.attendance_logs(tenant_id, scanned_at desc);
create index if not exists idx_audit_logs_tenant_created on public.audit_logs(tenant_id, created_at desc);
