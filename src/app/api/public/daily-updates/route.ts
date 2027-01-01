import { NextRequest } from "next/server";
import { DailyUpdateRepository } from "@/lib/repositories/dailyUpdateRepository";
import { DailyUpdateCategory } from "@/types/daily-update";
import { apiServerError, apiSuccess } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = new Set<DailyUpdateCategory>([
  "daily_update",
  "opportunity_radar",
  "scam_alert",
  "smart_reminder",
  "my_district",
]);

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawCat = searchParams.get("category");
    const district = searchParams.get("district") || undefined;

    const category: DailyUpdateCategory | "all" =
      rawCat && VALID_CATEGORIES.has(rawCat as DailyUpdateCategory)
        ? (rawCat as DailyUpdateCategory)
        : "all";

    const items = await DailyUpdateRepository.list({
      onlyPublished: true,
      category,
      district,
    });

    const res = apiSuccess(items);
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (err) {
    return apiServerError("Failed to load daily updates", err);
  }
}
