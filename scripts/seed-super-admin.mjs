import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const email = (process.env.SUPER_ADMIN_EMAIL || "admin@autoscriptpro.in")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || process.argv[2];

  if (!databaseUrl) {
    console.error("Error: DATABASE_URL is not set.");
    process.exit(1);
  }

  if (!password || password.length < 6) {
    console.error(
      "Usage: node scripts/seed-super-admin.mjs <password> (or set SUPER_ADMIN_PASSWORD env var, min 6 chars)"
    );
    process.exit(1);
  }

  const sql = neon(databaseUrl);
  const passwordHash = await bcrypt.hash(password, 12);

  await sql`
    insert into public.users (email, password_hash, role)
    values (${email}, ${passwordHash}, 'super_admin')
    on conflict (email) do update
      set password_hash = excluded.password_hash,
          role = 'super_admin'
  `;

  console.log(`Super admin seeded successfully: ${email}`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
