import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { rejectServiceSchema } from "@/lib/validations/schemas";
import {
  apiError,
  apiSuccess,
  apiNotFound,
  apiServerError,
} from "@/lib/api-response";
import { guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

interface Context {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(req: NextRequest, { params }: Context) {
  const guard = await guardAdminMutation(req, "ADMIN", rejectServiceSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid service ID format", "BAD_REQUEST", 400);

  try {
    const updated = await ServiceRepository.rejectService(
      id,
      admin.email,
      sanitizeText(data.reason),
      admin.uid
    );

    if (!updated) {
      return apiNotFound(`Service with ID ${id} not found`);
    }

    return apiSuccess(
      updated,
      `Service "${updated.title_en}" has been marked as rejected.`
    );
  } catch (err: any) {
    return apiServerError("Failed to reject service", err?.message);
  }
}
