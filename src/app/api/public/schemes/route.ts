import { NextRequest } from "next/server";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const department = searchParams.get("department") || undefined;

    const schemes = await SchemeRepository.list(search, department, true);
    return apiSuccess(schemes, "Published welfare schemes retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve schemes", err?.message);
  }
}
