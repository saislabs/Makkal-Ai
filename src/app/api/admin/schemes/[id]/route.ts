import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { schemeUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid scheme ID format", "BAD_REQUEST", 400);

  try {
    const scheme = await SchemeRepository.getById(id);
    if (!scheme) return apiNotFound("Scheme not found");
    return apiSuccess(scheme, "Scheme fetched successfully");
  } catch (err: any) {
    return apiServerError("Failed to fetch scheme", err?.message);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "EDITOR", schemeUpdateSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid scheme ID format", "BAD_REQUEST", 400);

  try {
    const existing = await SchemeRepository.getById(id);
    if (!existing) return apiNotFound("Scheme not found");

    if (
      admin.role === "EDITOR" &&
      (existing.status === "published" || existing.status === "verified")
    ) {
      return apiError(
        "Editors cannot modify already verified or published welfare schemes directly.",
        "FORBIDDEN",
        403
      );
    }

    if (
      admin.role !== "SUPER_ADMIN" &&
      data.status &&
      ["published", "verified", "rejected", "archived"].includes(data.status)
    ) {
      return apiError(
        "Only authorized publishers can change welfare scheme status to published, verified, rejected, or archived.",
        "FORBIDDEN",
        403
      );
    }

    const sanitized: Record<string, any> = { ...data };
    for (const k of [
      "title_en",
      "title_ta",
      "department_en",
      "department_ta",
      "benefit_en",
      "benefit_ta",
      "target_audience_en",
      "target_audience_ta",
      "short_desc_en",
      "short_desc_ta",
      "source_reference",
    ]) {
      if (typeof sanitized[k] === "string") {
        sanitized[k] = sanitizeText(sanitized[k]);
      }
    }
    if (Array.isArray(sanitized.eligibility_en)) {
      sanitized.eligibility_en = sanitized.eligibility_en.map((e: string) => sanitizeText(e)).filter(Boolean);
    }
    if (Array.isArray(sanitized.eligibility_ta)) {
      sanitized.eligibility_ta = sanitized.eligibility_ta.map((e: string) => sanitizeText(e)).filter(Boolean);
    }
    if (Array.isArray(sanitized.required_documents)) {
      sanitized.required_documents = sanitized.required_documents.map((d: string) => sanitizeText(d)).filter(Boolean);
    }

    const updated = await SchemeRepository.update(
      id,
      sanitized,
      admin.email,
      admin.uid
    );
    if (!updated) return apiNotFound("Scheme not found");
    revalidatePath("/");
    revalidatePath("/schemes");
    revalidatePath("/book");
    return apiSuccess(updated, "Scheme updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update scheme", err?.message);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }
  const auth = await authorizeAdmin("SUPER_ADMIN");
  if (auth.error) return auth.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid scheme ID format", "BAD_REQUEST", 400);

  try {
    const deleted = await SchemeRepository.delete(id, auth.admin.email, auth.admin.uid);
    if (!deleted) return apiNotFound("Scheme not found");
    revalidatePath("/");
    revalidatePath("/schemes");
    revalidatePath("/book");
    return apiSuccess({ deletedId: id }, "Scheme deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete scheme", err?.message);
  }
}
