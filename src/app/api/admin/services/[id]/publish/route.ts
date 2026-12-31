import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { publishStatusSchema } from "@/lib/validations/schemas";
import {
  apiError,
  apiSuccess,
  apiNotFound,
  apiServerError,
} from "@/lib/api-response";
import { guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";

interface Context {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(req: NextRequest, { params }: Context) {
  // Strictly authorized publishers (SUPER_ADMIN) can publish or unpublish live catalog records
  const guard = await guardAdminMutation(req, "SUPER_ADMIN", publishStatusSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid service ID format", "BAD_REQUEST", 400);

  try {
    const updated = await ServiceRepository.setPublishStatus(
      id,
      data.status,
      admin.email,
      admin.uid
    );

    if (!updated) {
      return apiNotFound(`Service with ID ${id} not found`);
    }

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
    return apiSuccess(updated, `Service status updated to ${data.status}`);
  } catch (err: any) {
    return apiServerError("Failed to change service status", err?.message);
  }
}
