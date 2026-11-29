import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { checkNeonAuthHealth } from "@/lib/neon-auth";
import { checkStorageHealth } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const results: Record<string, unknown> = {};
  let allOk = true;

  // 1. Postgres (Neon Serverless + Drizzle)
  try {
    const db = getDb();
    await db.execute(sql`select 1 as ok`);
    results.postgres = { ok: true };
  } catch (err: unknown) {
    allOk = false;
    results.postgres = {
      ok: false,
      error: err instanceof Error ? err.message : "Postgres check failed",
    };
  }

  // 2. Neon Auth (Base URL + JWKS)
  try {
    results.auth = await checkNeonAuthHealth();
  } catch (err: unknown) {
    allOk = false;
    results.auth = {
      ok: false,
      error: err instanceof Error ? err.message : "Neon Auth check failed",
    };
  }

  // 3. Neon Object Storage (S3 bucket `uploads`)
  try {
    results.objectStorage = await checkStorageHealth();
  } catch (err: unknown) {
    allOk = false;
    results.objectStorage = {
      ok: false,
      error: err instanceof Error ? err.message : "Object Storage check failed",
    };
  }

  return NextResponse.json(
    { ok: allOk, services: results },
    { status: allOk ? 200 : 503 }
  );
}
