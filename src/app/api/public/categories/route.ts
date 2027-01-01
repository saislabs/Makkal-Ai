import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await CategoryRepository.list();
    const res = apiSuccess(categories, "Public categories retrieved successfully");
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (err: any) {
    return apiServerError("Failed to retrieve categories", err?.message);
  }
}
