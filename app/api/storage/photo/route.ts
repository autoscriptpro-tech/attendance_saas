import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant-auth";
import { getPresignedDownloadUrl, uploadObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key") || "";

    // Only allow serving member profile photos from the photos/ prefix
    if (!key.startsWith("photos/") || key.includes("..")) {
      return NextResponse.json({ error: "Invalid photo key" }, { status: 400 });
    }

    const signedUrl = await getPresignedDownloadUrl(key, 3600);
    return NextResponse.redirect(signedUrl, { status: 302 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load photo";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || ctx.isStaff) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "File must be an image" }, { status: 400 });
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image must be smaller than 2 MB" },
        { status: 400 }
      );
    }

    const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "");
    const key = `photos/${ctx.tenant.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    await uploadObject(key, bytes, file.type);

    const photoUrl = `/api/storage/photo?key=${encodeURIComponent(key)}`;
    return NextResponse.json({ ok: true, key, photoUrl });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Photo upload failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
