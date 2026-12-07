import { NextRequest } from "next/server";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { parsePositiveInt } from "@/lib/security/admin-guard";
import { getPublicServicesCatalog } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parsePositiveInt(searchParams.get("page"), 1, 1000);
    const pageSize = parsePositiveInt(searchParams.get("pageSize"), 10, 100);
    const search = (searchParams.get("search") || searchParams.get("q") || "").trim() || undefined;
    const category = searchParams.get("category") || undefined;
    const department = searchParams.get("department") || undefined;
    const fee = (searchParams.get("fee") as "all" | "free" | "paid") || undefined;
    const includeUpcoming = searchParams.get("includeUpcoming") === "true";

    const result = await getPublicServicesCatalog({
      page,
      pageSize,
      search,
      category,
      department,
      fee,
      includeUpcoming,
    });

    const response = apiSuccess(
      result.services,
      includeUpcoming
        ? "Published and upcoming services retrieved successfully"
        : "Published services retrieved successfully",
      result.meta
    );
    response.headers.set("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    return response;
  } catch (err: any) {
    return apiServerError("Failed to retrieve services", err?.message);
  }
}
