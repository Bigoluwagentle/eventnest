import { NextResponse } from "next/server";
import { adminDb } from "@/server/firebase/admin";
import { requireUser } from "@/server/auth/verify";
import { handleError } from "@/server/errors";
import { initUser } from "@/server/users/service";
import { initUserSchema } from "@/lib/schemas/auth";

export async function POST(request) {
  try {
    const decoded = await requireUser(request);
    const body = await request.json().catch(() => ({}));
    const input = initUserSchema.parse(body);
    const result = await initUser(adminDb, decoded, input);
    return NextResponse.json(result);
  } catch (err) {
    return handleError(err);
  }
}