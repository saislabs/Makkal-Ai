import { NextRequest } from "next/server";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { getPublicServiceBySlugOrId } from "@/lib/services/public-catalog";

interface Context {
  params: Promise<{
    slug: string;
  }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const { slug } = await params;
    const result = await getPublicServiceBySlugOrId(slug);

    if (result.state === "not_found") {
      return apiNotFound(`Government service '${slug}' not found`);
    }

    if (result.state === "pending") {
      return apiError(
        "This service is currently pending official verification and is not yet open for public access.",
        "SERVICE_PENDING_VERIFICATION",
        403,
        result.details
      );
    }

    const response = apiSuccess(
      {
        service: result.service,
        related: result.related,
      },
      "Service details retrieved successfully"
    );
    response.headers.set("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    return response;
  } catch (err: any) {
    return apiServerError("Failed to retrieve service details", err?.message);
  }
}
