import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { cscLoginSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { CSC_SESSION_COOKIE_NAME, signCscSessionToken } from "@/lib/security/csc-auth";
import { apiError, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";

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

    if (result.errorCode) {
      return apiError(
        result.reason || "Account requires admin approval.",
        result.errorCode,
        403,
        { approvalStatus: result.center.approvalStatus, centerName: result.center.centerName }
      );
    }

    const now = Date.now();
    const token = signCscSessionToken({
      centerId: result.center.id,
      cscCode: result.center.cscCode,
      centerName: result.center.centerName,
      email: result.center.email,
      role: "CSC_PARTNER",
      issuedAt: now,
      expiresAt: now + 8 * 60 * 60 * 1000,
    });

    const cookieStore = await cookies();
    cookieStore.set(CSC_SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 8 * 60 * 60,
    });

    return apiSuccess({ center: result.center }, "CSC Partner logged in successfully.");
  } catch (err) {
    return apiServerError("CSC login failed", err);
  }
}
