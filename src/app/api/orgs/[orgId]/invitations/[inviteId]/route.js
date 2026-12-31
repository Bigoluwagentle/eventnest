import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireVerifiedUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { revokeInvitation } from "@/server/orgs/service";
import { idSchema } from "@/lib/schemas/org";

export async function DELETE(request, { params }) {
  try {
    const p = await params;
    const orgId = idSchema.parse(p.orgId);
    const inviteId = idSchema.parse(p.inviteId);
    const decoded = await requireVerifiedUser(request);
    await revokeInvitation(adminDb, decoded, orgId, inviteId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}