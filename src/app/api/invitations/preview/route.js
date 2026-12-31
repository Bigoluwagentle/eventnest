import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { handleError } from "@/server/errors";
import { previewInvitation } from "@/server/orgs/service";
import { inviteTokenSchema } from "@/lib/schemas/org";

export async function POST(request) {
  try {
    const { inviteId, token } = inviteTokenSchema.parse(await request.json());
    return NextResponse.json(await previewInvitation(adminDb, inviteId, token));
  } catch (err) {
    return handleError(err);
  }
}