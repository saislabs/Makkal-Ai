import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  getAuthenticatedAdmin,
} from "@/lib/firebase/auth";
import { adminAuth } from "@/lib/firebase/admin";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { revokeSessionToken, verifySessionToken } from "@/lib/security/token";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AuditRepository } from "@/lib/repositories/auditRepository";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const admin = await getAuthenticatedAdmin();
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sessionCookie) {
    const parsed = verifySessionToken(sessionCookie);
    try {
      await revokeSessionToken(sessionCookie, parsed?.expiresAt);
    } catch {
      return apiError(
        "Session revocation store unavailable. Please try again.",
        "REVOCATION_UNAVAILABLE",
        503
      );
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME);

  if (admin) {
    if (adminAuth && admin.uid && admin.uid !== "admin-uid" && admin.uid !== "super-admin-01") {
      await adminAuth.revokeRefreshTokens(admin.uid).catch(() => {});
    }
    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "LOGOUT",
      collectionName: "auth",
      documentId: admin.uid,
      details: `Administrator logged out: ${admin.displayName} (${admin.role})`,
      actionResult: "SUCCESS",
    });
  }

  return apiSuccess({ loggedOut: true }, "Session cleared successfully");
}
