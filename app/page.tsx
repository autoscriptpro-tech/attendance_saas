import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/auth-config";
import {
  QrCode,
  Camera,
  Users,
  CalendarRange,
  ShieldCheck,
  CloudUpload,
  FileSpreadsheet,
  MessageCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  Lock,
  Dumbbell,
  GraduationCap,
  Building2,
  Mail,
} from "lucide-react";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: Camera,
    title: "Mobile QR Scanner & Live Presence",
    desc: "Fast camera scanning with torch & rear-camera support, manual Reg No fallback, and an optional Check-In / Check-Out live presence board.",
    color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  },
  {
    icon: CalendarRange,
    title: "Monthly Attendance Register",
    desc: "Full Members × Days matrix view (Present, Absent, Holiday) calculated automatically from each organization's custom working days and holidays.",
    color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  {
    icon: QrCode,
    title: "Bulk QR Badges & Public Digital Pass",
    desc: "Print 3-column A4 QR badge sheets with member photos, or share a live Public Pass link directly to WhatsApp in one click.",
    color: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  {
    icon: FileSpreadsheet,
    title: "CSV Bulk Import & Filtered Logs",
    desc: "Onboard hundreds of members via CSV with duplicate detection, filter logs by date range or member, and see who scanned each entry.",
    color: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  {
    icon: Users,
    title: "Staff Gatekeeper Roles",
    desc: "Create restricted scanner-staff accounts with instant enable/disable controls so front-desk staff can scan without editing member records.",
    color: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  },
  {
    icon: Mail,
    title: "3-Day Expiry Alerts & Cloud Backups",
    desc: "Automated daily emails to students & admins 3 days before expiry via free Gmail SMTP, plus WhatsApp reminders and Neon Object Storage backups.",
    color: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  },
];

export default async function LandingPage() {
  const user = await getSessionUser();
  const isSuperAdmin =
    user?.role === "super_admin" || isSuperAdminEmail(user?.email);
  const dashboardHref = !user
    ? "/login"
    : isSuperAdmin
    ? "/super-admin"
    : user.role === "tenant_staff"
    ? "/dashboard/scanner"
    : "/dashboard";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <QrCode className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              Attendance<span className="text-indigo-400">Tracker</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#use-cases" className="hover:text-white transition-colors">
              Use Cases
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <Link href="/docs" className="hover:text-white transition-colors">
              Documentation
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/docs"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 hover:bg-slate-900 text-slate-300 text-xs font-semibold transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Docs</span>
            </Link>
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold shadow-md shadow-indigo-600/25 transition-all"
            >
              <span>{user ? "Open Portal" : "Sign In"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/70">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-indigo-900/35 via-slate-950 to-slate-950 pointer-events-none" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Multi-Tenant QR Attendance &amp; Identity Verification SaaS</span>
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Fast QR Attendance for{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300">
                Schools, Gyms &amp; Teams
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              Provision isolated organization portals with custom license dates, scan member QR badges
              from any phone, track In/Out presence, send 3-day automated expiry alerts, and export
              monthly registers—powered by Neon Postgres &amp; Object Storage.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
              <Link
                href={dashboardHref}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-xl shadow-indigo-600/25 transition-all"
              >
                <span>{user ? "Go to Dashboard" : "Launch Client Portal"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/docs"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition-all"
              >
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <span>Read Documentation</span>
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Neon Postgres Isolation
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-400" />
                Optional In / Out Tracking
              </span>
              <span className="flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                WhatsApp + 3-Day Email Alerts
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-cyan-400" />
                Staff Gatekeeper Roles
              </span>
            </div>
          </div>

          {/* Right Hero Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                    <QrCode className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Live Attendance Station</div>
                    <div className="text-[11px] text-slate-400">Multi-Tenant Portal</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-emerald-300">CHECKED IN &bull; 09:02 AM</div>
                  <div className="text-sm font-bold text-white mt-0.5">Alice Johnson (S1001)</div>
                  <div className="text-[11px] text-emerald-200/70 mt-0.5">
                    Active Membership &bull; Valid until Mar 31, 2027
                  </div>
                </div>
                <CheckCircle2 className="w-7 h-7 text-emerald-400 flex-shrink-0" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Inside Now</div>
                  <div className="text-lg font-bold text-white mt-0.5">42</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Attendance</div>
                  <div className="text-lg font-bold text-indigo-400 mt-0.5">94.5%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Expiring ≤3d</div>
                  <div className="text-lg font-bold text-amber-400 mt-0.5">3</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Monthly Register (Dec)</span>
                <div className="flex items-center gap-1 font-mono font-bold">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">P</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">P</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">H</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">P</span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400">A</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases Strip */}
      <section id="use-cases" className="border-b border-slate-800/70 bg-slate-900/30 py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Dumbbell,
              title: "Gyms & Fitness Studios",
              desc: "Track member check-ins, auto-flag expired plans at the gate, and send 3-day renewal reminders on email & WhatsApp.",
            },
            {
              icon: GraduationCap,
              title: "Schools & Coaching Centers",
              desc: "Import student rosters via CSV, print bulk A4 QR ID sheets, and export monthly attendance registers with custom holidays.",
            },
            {
              icon: Building2,
              title: "Offices & Co-Working",
              desc: "Enable Check-In / Check-Out mode per organization to monitor live on-premise presence and daily cloud backups.",
            },
          ].map((u) => {
            const Icon = u.icon;
            return (
              <div
                key={u.title}
                className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-start gap-4"
              >
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex-shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{u.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{u.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Everything You Need to Run Attendance
          </h2>
          <p className="mt-3 text-sm text-slate-400">
            Built for speed at the check-in desk and clarity in the back office.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${f.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">{f.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-t border-slate-800/70 bg-slate-900/40 py-20"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              How It Works in 3 Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Provision Organization",
                desc: "Super Admin creates a tenant portal with a custom license date and optionally enables Check-In / Check-Out mode.",
              },
              {
                step: "02",
                title: "Import Members & Share Passes",
                desc: "Add or CSV-import members with emails & photos, print A4 QR badge sheets, or send Public Digital Pass links via WhatsApp.",
              },
              {
                step: "03",
                title: "Scan, Alert & Export",
                desc: "Admins or Staff scan QR codes on mobile, students get automated 3-day expiry emails, and daily backups run to Neon Object Storage.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl bg-slate-950 border border-slate-800"
              >
                <span className="font-mono text-xs font-bold text-indigo-400">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-bold text-white mt-2">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-indigo-600/20"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Explore Full User &amp; Admin Documentation</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800 py-8 text-xs text-slate-500">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            AttendanceTracker SaaS &bull; Built on Next.js, Neon Postgres &amp; Object Storage
          </div>
          <div className="flex items-center gap-5">
            <Link href="/docs" className="hover:text-slate-300">
              Documentation
            </Link>
            <Link href="/login" className="hover:text-slate-300">
              Portal Login
            </Link>
            <Link href="/api/health" className="hover:text-slate-300">
              System Status
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
