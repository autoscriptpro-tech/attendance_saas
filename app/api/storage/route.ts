import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tenants } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import {
  deleteObject,
  getPresignedDownloadUrl,
  uploadObject,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = getDb();
    const [tenant] = await db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.admin_user_id, user.id))
      .limit(1);

    const scopeId = tenant?.id || user.id;
    const body = await request.json();
    const filename =
      typeof body.filename === "string" && body.filename.trim()
        ? body.filename.trim().replace(/[^a-zA-Z0-9._-]/g, "_")
        : `export_${Date.now()}.txt`;
    const content = typeof body.content === "string" ? body.content : "";
    const contentType =
      typeof body.contentType === "string" ? body.contentType : "text/plain";

    const key = `${scopeId}/${Date.now()}_${filename}`;
    await uploadObject(key, content, contentType);
    const downloadUrl = await getPresignedDownloadUrl(key, 300);

    return NextResponse.json({ ok: true, key, downloadUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");
    if (!key) {
      return NextResponse.json({ error: "Missing key" }, { status: 400 });
    }

    await deleteObject(key);
    return NextResponse.json({ ok: true, deleted: key });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
