import "server-only";
import { adminAuth } from "@/server/firebase/admin";
import { ApiError } from "@/server/errors";

// Every protected route starts with this. It is the equivalent of a
// callable function's automatic auth check.
export async function requireUser(request, { checkRevoked = false } = {}) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sign in required");
  }
  try {
    return await adminAuth.verifyIdToken(token, checkRevoked);
  } catch {
    throw new ApiError(401, "INVALID_TOKEN", "Session expired. Sign in again.");
  }
}