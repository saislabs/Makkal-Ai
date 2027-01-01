import { NextRequest } from "next/server";
import { getAuthenticatedCscSession } from "@/lib/security/csc-auth";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import { cscProfileUpdateSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import type { GovernmentService } from "@/types/service";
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
    const [bookings, servicesRes, schemesList, categories] = await Promise.all([
      CscRepository.listBookingsForCenter(center.id),
      ServiceRepository.list({ page: 1, pageSize: 1000, onlyPublished: false }),
      SchemeRepository.list(undefined, undefined, false),
      CategoryRepository.list(),
    ]);

    const mergedCatalog: GovernmentService[] = [];
    const seenSlugs = new Set<string>();

    for (const srv of servicesRes.services) {
      if (srv.status === "archived") continue;
      const key = (srv.slug || srv.id).toLowerCase();
      if (!seenSlugs.has(key)) {
        seenSlugs.add(key);
        mergedCatalog.push(srv);
      }
    }

    for (const sch of schemesList) {
      if (sch.status === "archived") continue;
      const key = (sch.slug || sch.id).toLowerCase();
      if (!seenSlugs.has(key)) {
        seenSlugs.add(key);
        mergedCatalog.push(schemeToGovernmentService(sch));
      }
    }

    const res = apiSuccess({
      center: safeCenter,
      bookings,
      catalog: {
        services: mergedCatalog,
        categories,
      },
    });
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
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
