import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { KnowledgeRepository } from "@/lib/repositories/knowledgeRepository";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateLimit = await checkRateLimit(`search:${clientIp}`, 60, 60 * 1000);
  if (!rateLimit.success) {
    return apiError("Search rate limit exceeded. Please wait briefly.", "RATE_LIMIT_EXCEEDED", 429);
  }

  try {
    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("q") || searchParams.get("query") || "").slice(0, 200);

    if (!query.trim()) {
      return apiSuccess({
        services: [],
        schemes: [],
        knowledge: [],
        total: 0,
      });
    }

    const [servicesResult, schemes, knowledge] = await Promise.all([
      ServiceRepository.list({ search: query, onlyPublished: true, pageSize: 6 }),
      SchemeRepository.list(query, undefined, true),
      KnowledgeRepository.match(query),
    ]);

    const results = {
      services: servicesResult.services,
      schemes: schemes.slice(0, 4),
      knowledge: knowledge ? [knowledge] : [],
      total: servicesResult.services.length + schemes.slice(0, 4).length + (knowledge ? 1 : 0),
    };

    return apiSuccess(results, "Search completed successfully");
  } catch (err: any) {
    return apiServerError("Search failed", err?.message);
  }
}
