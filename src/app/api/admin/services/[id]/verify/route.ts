import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { verifyServiceActionSchema } from "@/lib/validations/schemas";
import {
  apiSuccess,
  apiError,
  apiNotFound,
  apiServerError,
} from "@/lib/api-response";
import { authorizeAdmin, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

interface Context {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(req: NextRequest, { params }: Context) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  // Only authorized verifiers (ADMIN or SUPER_ADMIN) may verify records
  const auth = await authorizeAdmin("ADMIN");
  if (auth.error) return auth.error;
  const admin = auth.admin;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid service ID format", "BAD_REQUEST", 400);

  try {
    const body = await req.json().catch(() => ({}));
    const payload = {
      verified_by: admin.email,
      verification_notes: sanitizeText(
        body.verification_notes || "Verified against official Tamil Nadu government source."
      ),
      confirm_accuracy: body.confirm_accuracy === true,
    };

    const validation = verifyServiceActionSchema.safeParse(payload);
    if (!validation.success) {
      return apiError(
        "Verification confirmation required",
        "VALIDATION_ERROR",
        422,
        validation.error.flatten()
      );
    }

    const existing = await ServiceRepository.getById(id);
    if (!existing) {
      return apiNotFound(`Service with ID ${id} not found`);
    }

    if (existing.created_by === admin.email && admin.role !== "SUPER_ADMIN") {
      return apiError(
        "Four-eyes principle: You cannot verify a record you imported or created.",
        "FORBIDDEN",
        403
      );
    }

    // ADMIN verifies to VERIFIED; SUPER_ADMIN can optionally publish directly
    const shouldPublish =
      admin.role === "SUPER_ADMIN" && body.publishImmediately !== false;

    const updated = shouldPublish
      ? await ServiceRepository.verifyAndPublish(
          id,
          admin.email,
          payload.verification_notes,
          admin.uid
        )
      : await ServiceRepository.verifyRecord(
          id,
          admin.email,
          payload.verification_notes,
          admin.uid
        );

    if (!updated) {
      return apiNotFound(`Service with ID ${id} not found`);
    }

    return apiSuccess(
      updated,
      shouldPublish
        ? `Service "${updated.title_en}" verified and published.`
        : `Service "${updated.title_en}" verified and queued for publication.`
    );
  } catch (err: any) {
    return apiServerError("Failed to verify service", err?.message);
  }
}
