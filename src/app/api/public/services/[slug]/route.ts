import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { normalizeApplicationSteps } from "@/lib/services/step-utils";

interface Context {
  params: Promise<{
    slug: string;
  }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const { slug } = await params;
    let service = await ServiceRepository.getBySlug(slug);

    if (!service) {
      service = await ServiceRepository.getById(slug);
    }

    if (!service || service.status === "draft" || service.status === "rejected" || service.status === "archived") {
      return apiNotFound(`Government service '${slug}' not found`);
    }

    if (service.status !== "published") {
      return apiError(
        "This service is currently pending official verification and is not yet open for public access.",
        "SERVICE_PENDING_VERIFICATION",
        403,
        {
          status: service.status,
          title_en: service.title_en,
          title_ta: service.title_ta,
          department_en: service.department_en,
          department_ta: service.department_ta,
        }
      );
    }

    // Retrieve related services in the same category
    const relatedList = await ServiceRepository.list({
      category: service.category_id,
      onlyPublished: true,
      pageSize: 4,
    });
    const related = relatedList.services.filter((s) => s.id !== service!.id).slice(0, 3);

    return apiSuccess(
      {
        service: {
          ...service,
          steps: normalizeApplicationSteps(service.steps, service.official_url),
        },
        related,
      },
      "Service details retrieved successfully"
    );
  } catch (err: any) {
    return apiServerError("Failed to retrieve service details", err?.message);
  }
}
