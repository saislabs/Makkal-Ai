import { NextRequest } from "next/server";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { apiSuccess, apiNotFound, apiServerError } from "@/lib/api-response";

interface Context {
  params: Promise<{
    slug: string;
  }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const { slug } = await params;
    let scheme = await SchemeRepository.getBySlug(slug, true);
    if (!scheme) {
      const byId = await SchemeRepository.getById(slug);
      if (byId && byId.status === "published") {
        scheme = byId;
      }
    }

    if (!scheme) {
      return apiNotFound(`Scheme '${slug}' not found`);
    }

    return apiSuccess(scheme, "Scheme details retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve scheme details", err?.message);
  }
}
