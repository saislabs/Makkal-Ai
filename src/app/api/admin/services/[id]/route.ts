import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { serviceUpdateSchema } from "@/lib/validations/schemas";
import {
  apiSuccess,
  apiError,
  apiNotFound,
  apiServerError,
} from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

interface Context {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid service ID format", "BAD_REQUEST", 400);

  try {
    const service = await ServiceRepository.getById(id);
    if (!service) return apiNotFound(`Service with ID ${id} not found`);

    return apiSuccess(service, "Service fetched successfully");
  } catch (err: any) {
    return apiServerError("Failed to fetch service", err?.message);
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  const guard = await guardAdminMutation(req, "EDITOR", serviceUpdateSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid service ID format", "BAD_REQUEST", 400);

  try {
    const existing = await ServiceRepository.getById(id);
    if (!existing) {
      return apiNotFound(`Service with ID ${id} not found`);
    }

    // Prevent EDITOR from tampering directly with already-published/verified records
    if (
      admin.role === "EDITOR" &&
      (existing.status === "published" || existing.status === "verified")
    ) {
      return apiError(
        "Editors cannot modify already verified or published services directly.",
        "FORBIDDEN",
        403
      );
    }

    if (admin.role !== "SUPER_ADMIN" && existing.status === "published") {
      return apiError(
        "Only authorized publishers can modify live published services directly.",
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
        "Only authorized publishers can change status to published, verified, rejected, or archived.",
        "FORBIDDEN",
        403
      );
    }

    const sanitizedData: Record<string, any> = { ...data };
    const textKeys = [
      "title_en",
      "title_ta",
      "department_en",
      "department_ta",
      "short_desc_en",
      "short_desc_ta",
      "detailed_desc_en",
      "detailed_desc_ta",
      "fee_en",
      "fee_ta",
      "processing_time_en",
      "processing_time_ta",
      "source_reference",
      "portal_name_en",
      "portal_name_ta",
      "verification_notes",
    ];
    for (const key of textKeys) {
      if (typeof sanitizedData[key] === "string") {
        sanitizedData[key] = sanitizeText(sanitizedData[key]);
      }
    }
    if (Array.isArray(sanitizedData.eligibility_en)) {
      sanitizedData.eligibility_en = sanitizedData.eligibility_en.map((e: string) => sanitizeText(e)).filter(Boolean);
    }
    if (Array.isArray(sanitizedData.eligibility_ta)) {
      sanitizedData.eligibility_ta = sanitizedData.eligibility_ta.map((e: string) => sanitizeText(e)).filter(Boolean);
    }
    if (Array.isArray(sanitizedData.required_documents)) {
      sanitizedData.required_documents = sanitizedData.required_documents.map((doc: any) => ({
        ...doc,
        name_en: sanitizeText(doc.name_en),
        name_ta: sanitizeText(doc.name_ta),
        description_en: sanitizeText(doc.description_en || ""),
        description_ta: sanitizeText(doc.description_ta || ""),
      }));
    }
    if (Array.isArray(sanitizedData.steps)) {
      sanitizedData.steps = sanitizedData.steps.map((st: any) => ({
        ...st,
        title_en: sanitizeText(st.title_en),
        title_ta: sanitizeText(st.title_ta),
        desc_en: sanitizeText(st.desc_en),
        desc_ta: sanitizeText(st.desc_ta),
        ...(st.action_url ? { action_url: st.action_url } : { action_url: undefined }),
      }));
    }

    const updated = await ServiceRepository.update(
      id,
      sanitizedData,
      admin.email,
      admin.uid
    );

    if (!updated) {
      return apiNotFound(`Service with ID ${id} not found`);
    }

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
    return apiSuccess(updated, "Service updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update service", err?.message);
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const auth = await authorizeAdmin("SUPER_ADMIN");
  if (auth.error) return auth.error;
  const admin = auth.admin;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid service ID format", "BAD_REQUEST", 400);

  try {
    const success = await ServiceRepository.delete(
      id,
      admin.email,
      admin.uid
    );
    if (!success) {
      return apiNotFound(`Service with ID ${id} not found or could not be deleted`);
    }

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
    return apiSuccess({ deletedId: id }, "Service deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete service", err?.message);
  }
}
