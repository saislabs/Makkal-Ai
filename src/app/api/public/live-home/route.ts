import { apiServerError, apiSuccess } from "@/lib/api-response";
import { getLiveHomePayload } from "@/lib/services/home-payload";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getLiveHomePayload();
    const res = apiSuccess(payload, "Live homepage catalog retrieved");
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (err) {
    return apiServerError("Failed to retrieve live homepage catalog", err);
  }
}
