-- ==============================================================
-- QR-Based Attendance SaaS - Supabase Schema & Permissions
-- ==============================================================

-- 1. Create Tables
create table if not exists public.tenants (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    admin_user_id uuid references auth.users(id) on delete set null,
    valid_until timestamptz not null default (now() + interval '30 days'),
    created_at timestamptz default now()
);

create table if not exists public.members (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id) on delete cascade,
    reg_no text not null, 
    full_name text not null,
    phone text,
    is_active boolean default true,
    membership_valid_until timestamptz,
    created_at timestamptz default now(),
    unique(tenant_id, reg_no) 
);

create table if not exists public.attendance_logs (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants(id) on delete cascade,
    member_id uuid not null references public.members(id) on delete cascade,
    scanned_at timestamptz default now(),
    scan_status text check (scan_status in ('success', 'expired_member', 'inactive')) default 'success'
);

-- 2. Indexes for lightning fast lookups
create index if not exists idx_tenants_admin on public.tenants(admin_user_id);
create index if not exists idx_members_tenant_reg on public.members(tenant_id, reg_no);
create index if not exists idx_attendance_logs_tenant_date on public.attendance_logs(tenant_id, scanned_at desc);

-- ==============================================================
-- 3. Table Grants (CRUCIAL: Enables service_role & authenticated roles)
-- ==============================================================
grant usage on schema public to anon, authenticated, service_role;

grant all on table public.tenants to service_role;
grant select, insert, update, delete on table public.tenants to authenticated;

grant all on table public.members to service_role;
grant select, insert, update, delete on table public.members to authenticated;

grant all on table public.attendance_logs to service_role;
grant select, insert, update, delete on table public.attendance_logs to authenticated;

grant usage, select on all sequences in schema public to authenticated, service_role;

-- ==============================================================
-- 4. Row Level Security (RLS) Setup
-- ==============================================================
alter table public.tenants enable row level security;
alter table public.members enable row level security;
alter table public.attendance_logs enable row level security;

-- Drop existing policies if re-running
drop policy if exists "Tenant admin can view own tenant" on public.tenants;
drop policy if exists "Tenant admin can update own tenant" on public.tenants;
drop policy if exists "Service role full access tenants" on public.tenants;

drop policy if exists "Tenant admin can view own members" on public.members;
drop policy if exists "Tenant admin can insert own members" on public.members;
drop policy if exists "Tenant admin can update own members" on public.members;
drop policy if exists "Tenant admin can delete own members" on public.members;
drop policy if exists "Service role full access members" on public.members;

drop policy if exists "Tenant admin can view own logs" on public.attendance_logs;
drop policy if exists "Tenant admin can insert own logs" on public.attendance_logs;
drop policy if exists "Service role full access attendance_logs" on public.attendance_logs;

-- Policies for Tenants Table
create policy "Tenant admin can view own tenant"
    on public.tenants for select
    to authenticated
    using (admin_user_id = auth.uid());

create policy "Tenant admin can update own tenant"
    on public.tenants for update
    to authenticated
    using (admin_user_id = auth.uid());

-- Policies for Members Table
create policy "Tenant admin can view own members"
    on public.members for select
    to authenticated
    using (
        tenant_id in (
            select id from public.tenants where admin_user_id = auth.uid()
        )
    );

create policy "Tenant admin can insert own members"
    on public.members for insert
    to authenticated
    with check (
        tenant_id in (
            select id from public.tenants where admin_user_id = auth.uid()
        )
    );

create policy "Tenant admin can update own members"
    on public.members for update
    to authenticated
    using (
        tenant_id in (
            select id from public.tenants where admin_user_id = auth.uid()
        )
    );

create policy "Tenant admin can delete own members"
    on public.members for delete
    to authenticated
    using (
        tenant_id in (
            select id from public.tenants where admin_user_id = auth.uid()
        )
    );

-- Policies for Attendance Logs Table
create policy "Tenant admin can view own logs"
    on public.attendance_logs for select
    to authenticated
    using (
        tenant_id in (
            select id from public.tenants where admin_user_id = auth.uid()
        )
    );

create policy "Tenant admin can insert own logs"
    on public.attendance_logs for insert
    to authenticated
    with check (
        tenant_id in (
            select id from public.tenants where admin_user_id = auth.uid()
        )
    );
