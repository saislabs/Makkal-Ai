import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { apiServerError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Only fetch verified and published services & welfare schemes from Admin catalog
    const [{ services }, schemes] = await Promise.all([
      ServiceRepository.list({
        onlyPublished: true,
        pageSize: 50,
      }),
      SchemeRepository.list(undefined, undefined, true),
    ]);

    const serviceSuggestions = services
      .filter((srv) => srv.status === "published")
      .map((srv) => ({
        id: srv.id,
        slug: srv.slug,
        kind: "service" as const,
        title_en: srv.title_en,
        title_ta: srv.title_ta,
        text_en: `How to apply for ${srv.title_en.replace(/\s+Guidance$/i, "")}?`,
        text_ta: `${srv.title_ta.replace(/\s+வழிகாட்டுதல்$/i, "")} விண்ணப்பிப்பது எப்படி?`,
        verified_date: srv.verification_date || srv.last_verified_date || "16 Apr 2025",
        department_en: srv.department_en,
      }));

    const existingSlugs = new Set(serviceSuggestions.map((s) => s.slug));
    const schemeSuggestions = schemes
      .filter((sch) => sch.status === "published" && !existingSlugs.has(sch.slug))
      .map((sch) => ({
        id: sch.id,
        slug: sch.slug,
        kind: "scheme" as const,
        title_en: sch.title_en,
        title_ta: sch.title_ta,
        text_en: `Who is eligible for ${sch.title_en}?`,
        text_ta: `${sch.title_ta} தகுதிகள் என்ன?`,
        verified_date: sch.verification_date || sch.last_verified_date || "16 Apr 2025",
        department_en: sch.department_en,
      }));

    const verifiedSuggestions = [...serviceSuggestions, ...schemeSuggestions];

    return new Response(
      JSON.stringify({
        success: true,
        data: verifiedSuggestions,
        message: "Verified suggested questions retrieved",
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: any) {
    return apiServerError("Failed to retrieve verified suggestions", err?.message);
  }
}
