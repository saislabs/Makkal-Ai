import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { parsePositiveInt } from "@/lib/security/admin-guard";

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

    const result = await ServiceRepository.list({
      page,
      pageSize,
      search,
      category,
      department,
      fee,
      onlyPublished: true,
    });

    return apiSuccess(result.services, "Published services retrieved successfully", {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    });
  } catch (err: any) {
    return apiServerError("Failed to retrieve services", err?.message);
  }
}
