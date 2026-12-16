import "server-only";
import { adminAuth } from "@/server/firebase/admin";
import { ApiError } from "@/server/errors";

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

// For anything involving money, organizations, or public content.
export async function requireVerifiedUser(request) {
  const decoded = await requireUser(request);
  if (!decoded.email_verified) {
    throw new ApiError(403, "EMAIL_NOT_VERIFIED", "Verify your email first");
  }
  return decoded;
}

// Platform admin actions check revocation too, so a revoked admin
// loses access immediately instead of after the token expires.
export async function requirePlatformAdmin(request) {
  const decoded = await requireUser(request, { checkRevoked: true });
  if (decoded.platformAdmin !== true) {
    throw new ApiError(403, "FORBIDDEN", "Not allowed");
  }
  return decoded;
}