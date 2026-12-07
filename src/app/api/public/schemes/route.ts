import { NextRequest } from "next/server";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { getPublicSchemesCatalog } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const department = searchParams.get("department") || undefined;

    const schemes = await getPublicSchemesCatalog({ search, department });
    const response = apiSuccess(schemes, "Published welfare schemes retrieved successfully");
    response.headers.set("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    return response;
  } catch (err: any) {
    return apiServerError("Failed to retrieve schemes", err?.message);
  }
}
