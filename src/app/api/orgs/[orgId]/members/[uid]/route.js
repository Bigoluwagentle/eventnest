import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireVerifiedUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { updateMemberRole, removeMember } from "@/server/orgs/service";
import { idSchema, roleSchema } from "@/lib/schemas/org";

export async function PATCH(request, { params }) {
  try {
    const p = await params;
    const orgId = idSchema.parse(p.orgId);
    const uid = idSchema.parse(p.uid);
    const decoded = await requireVerifiedUser(request);
    const { role } = roleSchema.parse(await request.json());
    await updateMemberRole(adminDb, decoded, orgId, uid, role);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(request, { params }) {
  try {
    const p = await params;
    const orgId = idSchema.parse(p.orgId);
    const uid = idSchema.parse(p.uid);
    const decoded = await requireVerifiedUser(request);
    await removeMember(adminDb, decoded, orgId, uid);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}