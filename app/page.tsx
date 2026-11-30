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
    icon: CloudUpload,
    title: "Neon Cloud Backups & Expiry Alerts",
    desc: "Automated daily JSON backups to Neon Object Storage, in-app expiry alerts with WhatsApp reminders, and optional Gmail SMTP digests.",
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <QrCode className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              Attendance<span className="text-indigo-400">Tracker</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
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
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-slate-950 to-slate-950 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Multi-Tenant QR Attendance &amp; Identity Verification SaaS</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1]">
            Fast QR Attendance for{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-300">
              Schools, Gyms &amp; Teams
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Provision isolated organization portals with custom license dates, scan member QR badges
            from any phone, track In/Out presence, and export monthly registers—powered by Neon
            Postgres and Object Storage.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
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

          {/* Trust Pills */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Tenant-Isolated Neon Postgres
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-400" />
              Optional Check-In / Check-Out
            </span>
            <span className="flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              1-Click WhatsApp Pass &amp; Expiry Alerts
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-cyan-400" />
              JWT Cookie Auth + Staff Roles
            </span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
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
                className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-colors"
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
                desc: "Add or CSV-import members with profile photos, print A4 QR badge sheets, or send Public Digital Pass links via WhatsApp.",
              },
              {
                step: "03",
                title: "Scan & Track Automatically",
                desc: "Admins or Staff scan QR codes on mobile, view live presence, export Monthly Registers, and rely on daily cloud backups.",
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
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Explore Full User &amp; Admin Documentation</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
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
