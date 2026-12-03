import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { apiSuccess, apiNotFound, apiServerError } from "@/lib/api-response";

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

    if (!service || service.status !== "published") {
      return apiNotFound(`Government service '${slug}' not found or is awaiting verification`);
    }

    // Retrieve related services in the same category
    const relatedList = await ServiceRepository.list({
      category: service.category_id,
      onlyPublished: true,
      pageSize: 4,
    });
    const related = relatedList.services.filter((s) => s.id !== service!.id).slice(0, 3);

    return apiSuccess({
      service,
      related,
    }, "Service details retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve service details", err?.message);
  }
}
