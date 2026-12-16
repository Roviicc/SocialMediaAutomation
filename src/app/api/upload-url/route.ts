import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db, MEDIA_BUCKET } from "@/lib/db";

// Gives the browser a one-time URL to upload a file straight to Supabase Storage
// (large videos never pass through the app server).
export async function POST(request: Request) {
  const { name, type } = (await request.json()) as { name?: string; type?: string };
  if (!type || !(type.startsWith("image/") || type.startsWith("video/"))) {
    return NextResponse.json({ error: "Only images and videos can be uploaded." }, { status: 400 });
  }
  const ext = (name?.split(".").pop() || type.split("/")[1] || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const now = new Date();
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;

  const { data, error } = await db().storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Could not create upload URL." }, { status: 500 });
  }
  const publicUrl = db().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
  return NextResponse.json({ path, token: data.token, publicUrl });
}
