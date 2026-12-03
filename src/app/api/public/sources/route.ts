import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";

export async function GET() {
  try {
    const sources = await SourceRepository.list();
    return apiSuccess(sources, "Verified government sources retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve government sources", err?.message);
  }
}
