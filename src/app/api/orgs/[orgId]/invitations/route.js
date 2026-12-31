import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireVerifiedUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { createInvitation } from "@/server/orgs/service";
import { idSchema, inviteSchema } from "@/lib/schemas/org";

export async function POST(request, { params }) {
  try {
    const orgId = idSchema.parse((await params).orgId);
    const decoded = await requireVerifiedUser(request);
    const input = inviteSchema.parse(await request.json());
    const { inviteId, token, expiresAtMs } = await createInvitation(adminDb, decoded, orgId, input);
    const link = `${new URL(request.url).origin}/invite/${inviteId}#${token}`;
    return NextResponse.json({ inviteId, link, expiresAtMs }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}