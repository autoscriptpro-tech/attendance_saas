import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { AlertTriangle, Clock, Mail, LogOut, ArrowRight } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ExpiredPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const db = getDb();
  const [tenant] = await db
    .select({ name: tenants.name, valid_until: tenants.valid_until })
    .from(tenants)
    .where(eq(tenants.admin_user_id, user.id))
    .limit(1);

  // If user is actually not expired (e.g. admin just extended), redirect to dashboard!
  if (tenant?.valid_until && new Date(tenant.valid_until).getTime() >= Date.now()) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-800/90 border border-slate-700/80 rounded-2xl shadow-2xl p-8 sm:p-10 text-center">
        {/* Warning Icon Badge */}
        <div className="mx-auto w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center text-amber-400 mb-6 shadow-lg shadow-amber-500/10">
          <AlertTriangle className="w-10 h-10" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Subscription Period Expired
        </h1>

        <p className="mt-3 text-slate-300 text-sm leading-relaxed">
          Access for <strong className="text-white">{tenant?.name || "your organization"}</strong> is
          currently paused because the subscription period ended on:
        </p>

        {/* Expiration detail pill */}
        <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-rose-300 text-sm font-medium">
          <Clock className="w-4 h-4 text-rose-400" />
          <span>{formatDate(tenant?.valid_until)}</span>
        </div>

        {/* Instructions */}
        <div className="mt-8 p-5 rounded-xl bg-slate-900/60 border border-slate-700/50 text-left">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Mail className="w-4 h-4 text-indigo-400" />
            How to Renew Access
          </h3>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Please reach out to platform management at{" "}
            <a
              href="mailto:admin@autoscriptpro.in"
              className="text-indigo-400 hover:text-indigo-300 underline font-medium"
            >
              admin@autoscriptpro.in
            </a>{" "}
            to renew your 30-day billing cycle. Once renewed by the admin, your account access will
            resume instantly.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors inline-flex items-center justify-center gap-2"
          >
            <span>Check Renewal Status</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <form action="/auth/signout" method="POST" className="w-full sm:w-auto">
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-sm font-medium transition-colors inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
