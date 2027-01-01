import { NextRequest } from "next/server";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { BookingMode } from "@/types/csc";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const district = searchParams.get("district") || undefined;
    const search = searchParams.get("search") || undefined;
    const rawMode = searchParams.get("mode");
    const mode: BookingMode | undefined =
      rawMode === "online" || rawMode === "offline" ? rawMode : undefined;

    const centers = await CscRepository.listPublicCentersWithAvailability({ district, search, mode });
    const res = apiSuccess(centers);
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (err) {
    return apiServerError("Failed to load nearby CSC centers", err);
  }
}
