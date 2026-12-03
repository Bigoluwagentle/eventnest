import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const ref = adminDb.collection("_health").doc("ping");
  await ref.set({ at: new Date().toISOString() });
  const snap = await ref.get();
  return NextResponse.json({ ok: true, data: snap.data() });
}