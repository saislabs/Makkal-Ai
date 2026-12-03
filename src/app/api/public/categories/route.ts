import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";

export async function GET() {
  try {
    const categories = await CategoryRepository.list();
    return apiSuccess(categories, "Public categories retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve categories", err?.message);
  }
}
