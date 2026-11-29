# QR-Based Attendance SaaS (Multi-Tenant)

A production-ready, multi-tenant QR code attendance and identity verification SaaS system built with **Next.js 14+ (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase SSR**.

Designed for deployment on Vercel at `attendancetracker.autoscriptpro.in`.

---

## 🌟 Key Features

1. **Single-Portal Multi-Tenancy**:
   - Central `/login` page for all organization admins and super administrators.
   - Complete data isolation enforced strictly by **Supabase Row Level Security (RLS)** tied to `auth.uid()`.
2. **Manual Subscription Period Enforcement**:
   - Access governed by `valid_until` timestamp in the `tenants` table.
   - Next.js Edge Middleware and layout checks verify subscription validity. Expired tenants are instantly redirected to `/expired`.
3. **Super Admin Console (`/super-admin`)**:
   - Protected route accessible exclusively to `SUPER_ADMIN_EMAIL`.
   - Provision new organizations (creates Supabase Auth user via Supabase Admin API + inserts tenant record).
   - Real-time subscription monitoring and a **"+30 Days" extension button**.
4. **Member Management (`/dashboard`)**:
   - Member CRUD with custom Registration Numbers (e.g., `S10011`, `MEM-001`).
   - QR Code generation using `react-qr-code`, encoding **ONLY** the `reg_no` string.
   - Printable identity badges / cards (with print media styles) and SVG download.
5. **Fast Attendance Scanner (`/dashboard/scanner`)**:
   - Mobile-responsive camera scanning with `html5-qrcode` (rear camera preference on phones).
   - **Crucial Manual Input Fallback**: Admins can type the `reg_no` if camera fails or in poor lighting.
   - Instant visual banners: **Green** for success, **Yellow** for inactive/expired members, **Red** for unknown codes.
   - Zero-dependency audio feedback via Web Audio API.
   - Live stream of recent attendance activity.
6. **Attendance History & Audit Logs (`/dashboard/logs`)**:
   - Searchable, filterable log history with CSV export.

---

## 🚀 Quick Start & Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Fill in your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPER_ADMIN_EMAIL=admin@autoscriptpro.in
NEXT_PUBLIC_APP_URL=https://attendancetracker.autoscriptpro.in
```

> **Note**: `SUPABASE_SERVICE_ROLE_KEY` is required on the server to provision new tenant auth users via `supabase.auth.admin.createUser`. It is never exposed to the client.

### 3. Apply Supabase Database Schema & RLS
Open the Supabase SQL Editor and execute the provided `supabase-schema.sql` script:
- Creates `tenants`, `members`, and `attendance_logs` tables.
- Creates foreign key constraints and performance indexes.
- Configures Row Level Security (RLS) policies ensuring tenant isolation.

### 4. Create the Initial Super Admin User
In your Supabase Dashboard:
1. Go to **Authentication** > **Users**.
2. Click **Add User** > **Create User**.
3. Use the email matching `SUPER_ADMIN_EMAIL` (e.g. `admin@autoscriptpro.in`) and set a password.
4. Auto-confirm email.

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Project Architecture

```
├── app/
│   ├── auth/
│   │   └── signout/route.ts        # Server logout endpoint
│   ├── dashboard/
│   │   ├── layout.tsx              # Tenant layout, validity check, header nav
│   │   ├── page.tsx                # Member management & summary metrics
│   │   ├── actions.ts              # Member CRUD Server Actions
│   │   ├── scanner/
│   │   │   ├── page.tsx            # Attendance scanner station
│   │   │   └── actions.ts          # Attendance verification server action
│   │   └── logs/
│   │       └── page.tsx            # Attendance history & CSV export
│   ├── expired/
│   │   └── page.tsx                # Subscription expired alert & renewal info
│   ├── login/
│   │   └── page.tsx                # Portal sign-in with Suspense boundary
│   ├── super-admin/
│   │   ├── page.tsx                # Super Admin management console
│   │   └── actions.ts              # Tenant provisioning & +30 days actions
│   ├── globals.css                 # Tailwind directives & badge print styles
│   ├── layout.tsx                  # Root layout
│   └── page.tsx                    # Role-based root redirect
├── components/
│   ├── CreateTenantModal.tsx       # Modal to create tenant & auth account
│   ├── ManualEntry.tsx             # Reg No manual input fallback
│   ├── MemberModal.tsx             # Add / edit member dialog
│   ├── MemberTable.tsx             # Member list with search & QR buttons
│   ├── QrCodeModal.tsx             # react-qr-code badge view & print modal
│   ├── QrScanner.tsx               # html5-qrcode camera scanner
│   ├── ScanResultBanner.tsx        # Visual banner (green/yellow/red) + chime
│   ├── ScannerClient.tsx           # Scanner page client coordinator
│   ├── TenantTable.tsx             # Super admin tenant table + renewal button
│   └── LogsClient.tsx              # Attendance history filter & table
├── lib/
│   └── utils.ts                    # Tailwind merge, date formatters, expiry checks
├── types/
│   └── database.types.ts           # TypeScript interfaces matching Supabase schema
├── utils/
│   └── supabase/
│       ├── client.ts               # Browser client (@supabase/ssr)
│       ├── server.ts               # Server Component client with cookies
│       ├── middleware.ts           # Middleware session refresher & expiry gate
│       └── admin.ts                # Service role client for tenant provisioning
├── middleware.ts                   # Next.js Edge Middleware
├── supabase-schema.sql             # SQL schema + complete RLS policies
└── package.json
```

---

## 🚢 Deploying to Vercel

1. Push this repository to GitHub or GitLab.
2. In Vercel, click **Import Project**.
3. Add the environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPER_ADMIN_EMAIL`
   - `NEXT_PUBLIC_APP_URL` = `https://attendancetracker.autoscriptpro.in`
4. Assign your custom domain `attendancetracker.autoscriptpro.in` in Vercel Project Settings > Domains.
5. Deploy!
"# attendance_saas" 
