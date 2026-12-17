import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/server/auth/verify";
import { handleError } from "@/server/errors";

export async function GET(request) {
  try {
    const decoded = await requirePlatformAdmin(request);
    return NextResponse.json({ ok: true, uid: decoded.uid });
  } catch (err) {
    return handleError(err);
  }
}