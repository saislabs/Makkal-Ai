import { NextRequest } from "next/server";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { cscRegisterSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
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

    const parsed = cscRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    const created = await CscRepository.registerCenter(parsed.data);
    return apiSuccess(
      created,
      "CSC Center registered! Please wait for Admin approval before logging in.",
      undefined,
      201
    );
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.includes("EMAIL_ALREADY_EXISTS")) {
      return apiError("An account with this email already exists.", "EMAIL_EXISTS", 409);
    }
    if (msg.includes("CSC_CODE_ALREADY_EXISTS")) {
      return apiError("This CSC / e-Sevai ID code is already registered.", "CSC_CODE_EXISTS", 409);
    }
    return apiServerError("Failed to register CSC center", err);
  }
}
