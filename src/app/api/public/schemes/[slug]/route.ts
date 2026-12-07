import { NextRequest } from "next/server";
import { apiSuccess, apiNotFound, apiServerError } from "@/lib/api-response";
import { getPublicSchemeBySlugOrId } from "@/lib/services/public-catalog";

interface Context {
  params: Promise<{
    slug: string;
  }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const { slug } = await params;
    const scheme = await getPublicSchemeBySlugOrId(slug);

    if (!scheme) {
      return apiNotFound(`Scheme '${slug}' not found`);
    }

    const response = apiSuccess(scheme, "Scheme details retrieved successfully");
    response.headers.set("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    return response;
  } catch (err: any) {
    return apiServerError("Failed to retrieve scheme details", err?.message);
  }
}
