import { NextRequest } from "next/server";
import { getAuthenticatedCscSession } from "@/lib/security/csc-auth";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { cscProfileUpdateSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  apiError,
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getAuthenticatedCscSession();
    if (!session) return apiUnauthorized("CSC Partner login required");

    const center = await CscRepository.getCenterById(session.centerId);
    if (!center) return apiUnauthorized("CSC center account not found");
    if (center.approvalStatus !== "approved") {
      return apiForbidden("CSC center account is not approved.");
    }

    const { passwordHash: _pw, ...safeCenter } = center;
    const bookings = await CscRepository.listBookingsForCenter(center.id);

    return apiSuccess({
      center: safeCenter,
      bookings,
    });
  } catch (err) {
    return apiServerError("Failed to load CSC partner session", err);
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  try {
    const session = await getAuthenticatedCscSession();
    if (!session) return apiUnauthorized("CSC Partner login required");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }

    const parsed = cscProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    const updated = await CscRepository.updateCenterProfile(session.centerId, parsed.data);
    if (!updated) return apiNotFound("CSC center not found");

    return apiSuccess(updated, "CSC center profile, photo, and location updated!");
  } catch (err) {
    return apiServerError("Failed to update CSC profile", err);
  }
}
