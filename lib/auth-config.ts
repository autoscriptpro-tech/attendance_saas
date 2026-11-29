export const SESSION_COOKIE_NAME = "attendance_session";

export function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "Missing or weak AUTH_SECRET environment variable (must be at least 16 characters)."
    );
  }
  return new TextEncoder().encode(secret);
}

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const configured =
    process.env.SUPER_ADMIN_EMAIL || "admin@autoscriptpro.in,autoscriptpro@gmail.com";
  const list = configured
    .toLowerCase()
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  return list.includes(email.toLowerCase().trim());
}
