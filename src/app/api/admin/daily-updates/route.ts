import { NextRequest } from "next/server";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { DailyUpdateRepository } from "@/lib/repositories/dailyUpdateRepository";
import { dailyUpdateCreateSchema } from "@/lib/validations/daily-update-schemas";
import { apiServerError, apiSuccess } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const items = await DailyUpdateRepository.list({ onlyPublished: false });
    return apiSuccess(items);
  } catch (err) {
    return apiServerError("Failed to load admin daily updates", err);
  }
}

export async function POST(req: NextRequest) {
  const guarded = await guardAdminMutation(req, "EDITOR", dailyUpdateCreateSchema);
  if (guarded.error) return guarded.error;

  try {
    const created = await DailyUpdateRepository.create(
      guarded.data,
      guarded.admin.email,
      guarded.admin.uid
    );
    return apiSuccess(
      created,
      "Daily update published and persisted until edited or deleted.",
      undefined,
      201
    );
  } catch (err) {
    return apiServerError("Failed to publish daily update", err);
  }
}
