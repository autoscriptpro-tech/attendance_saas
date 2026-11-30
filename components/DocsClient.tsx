"use client";

import { useState } from "react";
import Link from "next/link";
import {
  QrCode,
  Search,
  BookOpen,
  ShieldCheck,
  Camera,
  CalendarRange,
  Settings,
  CloudUpload,
  FileSpreadsheet,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Mail,
} from "lucide-react";

interface DocSection {
  id: string;
  title: string;
  category: string;
  keywords: string;
  icon: typeof BookOpen;
  content: React.ReactNode;
}

const SAMPLE_CSV = `reg_no,full_name,email,phone,membership_valid_until,is_active
S1001,Alice Johnson,alice@example.com,+919876543210,2027-03-31,true
S1002,Bob Smith,bob@example.com,+919876543211,2027-03-31,true`;

export default function DocsClient() {
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState("overview");
  const [copiedCsv, setCopiedCsv] = useState(false);

  const handleCopyCsv = async () => {
    await navigator.clipboard.writeText(SAMPLE_CSV);
    setCopiedCsv(true);
    setTimeout(() => setCopiedCsv(false), 2000);
  };

  const SECTIONS: DocSection[] = [
    {
      id: "overview",
      title: "Overview & Architecture",
      category: "Getting Started",
      keywords: "architecture neon postgres object storage jwt multi-tenant",
      icon: BookOpen,
      content: (
        <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <p>
            <strong>AttendanceTracker</strong> is a single-portal, multi-tenant QR code attendance
            and identity verification SaaS built with <strong>Next.js 14 (App Router)</strong>,{" "}
            <strong>Neon Serverless PostgreSQL</strong> (Drizzle ORM), and{" "}
            <strong>Neon Object Storage</strong> (S3-compatible).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs font-bold text-indigo-400 uppercase">Database</div>
              <div className="text-sm font-semibold text-white mt-1">Neon Postgres</div>
              <p className="text-xs text-slate-400 mt-1">
                Pooled serverless queries for runtime traffic; unpooled connection for migrations.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs font-bold text-emerald-400 uppercase">Authentication</div>
              <div className="text-sm font-semibold text-white mt-1">JWT + Bcrypt</div>
              <p className="text-xs text-slate-400 mt-1">
                HTTP-only HS256 session cookies with role claims and real-time staff status checks.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs font-bold text-cyan-400 uppercase">Storage</div>
              <div className="text-sm font-semibold text-white mt-1">Neon Object Storage</div>
              <p className="text-xs text-slate-400 mt-1">
                Stores member profile photos, CSV log snapshots, and automated daily JSON backups.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "roles",
      title: "User Roles & Access Control",
      category: "Getting Started",
      keywords: "roles super admin tenant admin staff gatekeeper permissions",
      icon: ShieldCheck,
      content: (
        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <p>
            Every user signs in through <code className="text-indigo-300">/login</code> and is routed by role:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Super Admin (<code className="text-indigo-300">/super-admin</code>)</strong>: Provisions
              organizations, sets custom license dates, toggles Check-In/Out mode, resets tenant admin
              passwords, and views the Platform Audit Trail.
            </li>
            <li>
              <strong>Tenant Admin (<code className="text-indigo-300">/dashboard</code>)</strong>: Full access to
              Members, Bulk QR Badges, CSV Import, QR Scanner, Logs, Monthly Register, and Settings.
            </li>
            <li>
              <strong>Scanner Staff (<code className="text-indigo-300">/dashboard/scanner</code>)</strong>: Restricted
              gatekeeper role created by a Tenant Admin. Can only access <strong>QR Scanner</strong> and{" "}
              <strong>Student Profile</strong>, and can be enabled or disabled anytime.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "members-csv",
      title: "Members, Photos & CSV Bulk Import",
      category: "Core Workflows",
      keywords: "members csv import photo upload email registration number reg_no",
      icon: FileSpreadsheet,
      content: (
        <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <p>
            Each member has a unique <strong>Registration Number (<code className="text-indigo-300">reg_no</code>)</strong>,
            optional <strong>Email</strong> (for 3-day automated expiry reminders), <strong>Phone</strong> (for
            WhatsApp sharing), membership validity date, and an optional <strong>profile photo</strong> stored in Neon
            Object Storage.
          </p>
          <div className="relative">
            <button
              type="button"
              onClick={handleCopyCsv}
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
            >
              {copiedCsv ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCsv ? "Copied" : "Copy CSV"}</span>
            </button>
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 overflow-x-auto font-mono">
              {SAMPLE_CSV}
            </pre>
          </div>
          <p className="text-xs text-slate-400">
            Duplicate registration numbers are automatically skipped during import.
          </p>
        </div>
      ),
    },
    {
      id: "badges-pass",
      title: "QR Badges & Public Member Pass",
      category: "Core Workflows",
      keywords: "qr badge bulk print pdf public pass link whatsapp share",
      icon: QrCode,
      content: (
        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Single Badge Modal</strong>: View a member&apos;s ID pass with their photo, download as SVG,
              print, copy their <strong>Public Pass Link</strong>, or click <strong>WhatsApp</strong> to share
              directly.
            </li>
            <li>
              <strong>Bulk Badges Sheet</strong>: Click <strong>Bulk Badges</strong> in the Members toolbar to
              render a 3-column A4 printable grid for all filtered members and save as PDF.
            </li>
            <li>
              <strong>Public Digital Pass (<code className="text-indigo-300">/pass/[token]</code>)</strong>: No login
              required. Members can open their link anytime to show their scannable QR code, active status,
              and live attendance percentage.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "scanner-checkout",
      title: "QR Scanner & Check-In / Check-Out",
      category: "Core Workflows",
      keywords: "qr scanner camera manual entry check-in check-out currently inside live board",
      icon: Camera,
      content: (
        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <p>
            Open <code className="text-indigo-300">/dashboard/scanner</code> on any phone or laptop with a camera.
            Includes rear-camera selection, torch toggle, 2.5-second scan debounce, audio feedback, and a{" "}
            <strong>Manual Entry</strong> fallback.
          </p>
          <p>
            By default, tenants run in <strong>In-Time Only</strong> mode. When enabled by a Super Admin, the
            first scan marks <strong className="text-indigo-300">IN</strong>, the second marks{" "}
            <strong className="text-cyan-300">OUT</strong>, and a live <strong>Currently Inside</strong> board
            appears below the scanner.
          </p>
        </div>
      ),
    },
    {
      id: "logs-register",
      title: "Attendance Logs & Monthly Register",
      category: "Reporting",
      keywords: "logs date range filter csv export monthly register matrix",
      icon: CalendarRange,
      content: (
        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Attendance Logs (<code className="text-indigo-300">/dashboard/logs</code>)</strong>: Filter by{" "}
              <strong>From Date</strong>, <strong>To Date</strong>, <strong>Member</strong>, or status, view{" "}
              <strong>Scanned By</strong> attribution, export CSV, or click <strong>Save to Cloud</strong>.
            </li>
            <li>
              <strong>Monthly Register (<code className="text-indigo-300">/dashboard/register</code>)</strong>: Select
              any month to view a Members × Days grid (<code className="text-emerald-400">P</code> = Present,{" "}
              <code className="text-rose-400">A</code> = Absent, <code className="text-amber-400">H</code> =
              Holiday/Off) with attendance % and Print / CSV export.
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: "settings-alerts",
      title: "Holidays, Staff & 3-Day Email Alerts",
      category: "Configuration",
      keywords: "holidays working days staff disable expiry alerts whatsapp gmail smtp student email",
      icon: Mail,
      content: (
        <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <p>
            In <code className="text-indigo-300">/dashboard/settings</code>, Tenant Admins can configure custom{" "}
            <strong>Working Days</strong> &amp; <strong>Holiday Dates</strong>, manage{" "}
            <strong>Scanner Staff</strong> accounts, and click <strong>Configure Email</strong> to connect a
            free Gmail + 16-character Google App Password.
          </p>
          <p>
            When configured, the daily cron automatically emails both the organization admin and any{" "}
            <strong>student/member with an email address</strong> 3 days before their membership expires. You
            can also trigger <strong>Email Students (≤3d)</strong> or <strong>WhatsApp Reminder</strong> manually
            from the Dashboard.
          </p>
        </div>
      ),
    },
    {
      id: "super-admin-backups",
      title: "Super Admin & Scheduled Backups",
      category: "Administration",
      keywords: "super admin custom license date password reset cron backup",
      icon: CloudUpload,
      content: (
        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Custom License Dates</strong>: Set an exact expiration date or use quick presets
              (+7d, +30d, +90d, +1 Yr), pause access immediately with <strong>Expire Now</strong>, or reset a
              tenant admin&apos;s password from <strong>Set License</strong>.
            </li>
            <li>
              <strong>Scheduled Daily Backups</strong>: Vercel Cron calls{" "}
              <code className="text-indigo-300">/api/cron/backup</code> daily at{" "}
              <code className="text-indigo-300">00:00 UTC</code> to back up active tenants to Neon Object Storage
              and send 3-day expiry alert emails.
            </li>
          </ul>
        </div>
      ),
    },
  ];

  const filtered = SECTIONS.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.keywords.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 text-white font-bold text-base">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
                <QrCode className="w-4 h-4" />
              </div>
              <span>
                Attendance<span className="text-indigo-400">Tracker</span>
              </span>
            </Link>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-800 text-indigo-300 border border-slate-700">
              Docs
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col lg:flex-row gap-8 flex-1">
        {/* Sidebar */}
        <aside className="lg:w-72 flex-shrink-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documentation..."
              className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {filtered.map((s) => {
              const Icon = s.icon;
              const isActive = activeId === s.id;
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={() => setActiveId(s.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                      : "text-slate-400 hover:text-white hover:bg-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{s.title}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 space-y-6 min-w-0">
          {/* Quick Start Hero Banner */}
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-indigo-600/20 via-slate-900 to-slate-900 border border-indigo-500/30">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              AttendanceTracker Documentation
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl">
              Complete guide for Super Admins, Tenant Administrators, and Scanner Staff.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href="#members-csv"
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-indigo-500/40 text-xs"
              >
                <div className="font-bold text-white">1. Import Members</div>
                <div className="text-slate-400 mt-0.5">CSV format + student emails</div>
              </a>
              <a
                href="#scanner-checkout"
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-indigo-500/40 text-xs"
              >
                <div className="font-bold text-white">2. Run QR Scanner</div>
                <div className="text-slate-400 mt-0.5">In/Out mode &amp; live board</div>
              </a>
              <a
                href="#settings-alerts"
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-indigo-500/40 text-xs"
              >
                <div className="font-bold text-white">3. Configure Alerts</div>
                <div className="text-slate-400 mt-0.5">Free Gmail SMTP &amp; holidays</div>
              </a>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
              No documentation sections matched &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((s) => {
              const Icon = s.icon;
              return (
                <section
                  key={s.id}
                  id={s.id}
                  className="scroll-mt-24 p-6 sm:p-7 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                        {s.category}
                      </div>
                      <h2 className="text-xl font-bold text-white">{s.title}</h2>
                    </div>
                  </div>
                  {s.content}
                </section>
              );
            })
          )}
        </main>
      </div>
    </div>
  );
}
