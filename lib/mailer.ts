import nodemailer from "nodemailer";

export interface SmtpOverride {
  user?: string | null;
  pass?: string | null;
}

export function resolveSmtpCredentials(override?: SmtpOverride | null) {
  const user = override?.user?.trim() || process.env.GMAIL_USER?.trim() || "";
  const pass =
    override?.pass?.trim() || process.env.GMAIL_APP_PASSWORD?.trim() || "";
  return { user, pass };
}

export function isMailerConfigured(override?: SmtpOverride | null): boolean {
  const { user, pass } = resolveSmtpCredentials(override);
  return Boolean(user && pass);
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  smtp,
}: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  smtp?: SmtpOverride | null;
}) {
  const { user, pass } = resolveSmtpCredentials(smtp);

  if (!user || !pass) {
    throw new Error(
      "Email is not configured. Click 'Configure Email' in Settings or set GMAIL_USER & GMAIL_APP_PASSWORD."
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  });

  await transporter.sendMail({
    from: `"AttendanceTracker" <${user}>`,
    to,
    subject,
    text,
    html: html || text.replace(/\n/g, "<br/>"),
  });
}
