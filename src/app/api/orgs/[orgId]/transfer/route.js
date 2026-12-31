import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireVerifiedUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { transferOwnership } from "@/server/orgs/service";
import { idSchema, transferSchema } from "@/lib/schemas/org";

export async function POST(request, { params }) {
  try {
    const orgId = idSchema.parse((await params).orgId);
    const decoded = await requireVerifiedUser(request);
    const { targetUid } = transferSchema.parse(await request.json());
    await transferOwnership(adminDb, decoded, orgId, targetUid);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}