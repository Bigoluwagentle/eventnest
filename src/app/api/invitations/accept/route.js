import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireVerifiedUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { acceptInvitation } from "@/server/orgs/service";
import { inviteTokenSchema } from "@/lib/schemas/org";

export async function POST(request) {
  try {
    const decoded = await requireVerifiedUser(request);
    const { inviteId, token } = inviteTokenSchema.parse(await request.json());
    return NextResponse.json(await acceptInvitation(adminDb, decoded, inviteId, token));
  } catch (err) {
    return handleError(err);
  }
}