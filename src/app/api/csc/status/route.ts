import { NextRequest } from "next/server";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { cscLoginSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { apiError, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }

    const parsed = cscLoginSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    const result = await CscRepository.verifyCenterCredentials(
      parsed.data.email,
      parsed.data.password
    );

    if (result.errorCode === "INVALID_CREDENTIALS" || !result.center) {
      return apiError("Invalid CSC email or password.", "INVALID_CREDENTIALS", 401);
    }

    return apiSuccess({
      centerName: result.center.centerName,
      cscCode: result.center.cscCode,
      district: result.center.district,
      approvalStatus: result.center.approvalStatus,
      rejectionReason: result.center.rejectionReason || null,
    });
  } catch (err) {
    return apiServerError("Failed to check CSC approval status", err);
  }
}
