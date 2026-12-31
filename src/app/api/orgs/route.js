import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireVerifiedUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { createOrganization } from "@/server/orgs/service";
import { createOrgSchema } from "@/lib/schemas/org";

export async function POST(request) {
  try {
    const decoded = await requireVerifiedUser(request);
    const input = createOrgSchema.parse(await request.json());
    const result = await createOrganization(adminDb, decoded, input);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}