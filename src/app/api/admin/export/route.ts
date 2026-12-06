import { NextRequest } from "next/server";
import { z } from "zod";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { authorizeAdmin } from "@/lib/security/admin-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { formatCsvField } from "@/lib/security/sanitize";
import { apiError, apiServerError } from "@/lib/api-response";
import type { GovernmentScheme, GovernmentService } from "@/types/service";

export const dynamic = "force-dynamic";

const exportFormatSchema = z.enum(["csv", "json"]);
const exportResourceSchema = z.enum(["services", "schemes", "all"]);

function minimizeServiceExport(s: GovernmentService) {
  return {
    id: s.id,
    slug: s.slug,
    title_en: s.title_en,
    title_ta: s.title_ta,
    department_en: s.department_en,
    department_ta: s.department_ta,
    category_id: s.category_id,
    category_en: s.category_en,
    short_desc_en: s.short_desc_en,
    short_desc_ta: s.short_desc_ta,
    fee_amount: s.fee_amount,
    fee_en: s.fee_en,
    fee_ta: s.fee_ta,
    processing_time_en: s.processing_time_en,
    official_url: s.official_url,
    source_reference: s.source_reference || "",
    status: s.status,
    last_verified_date: s.last_verified_date || s.verification_date || "",
  };
}

function minimizeSchemeExport(sch: GovernmentScheme) {
  return {
    id: sch.id,
    slug: sch.slug,
    title_en: sch.title_en,
    title_ta: sch.title_ta,
    department_en: sch.department_en,
    department_ta: sch.department_ta,
    benefit_en: sch.benefit_en,
    benefit_ta: sch.benefit_ta,
    short_desc_en: sch.short_desc_en,
    short_desc_ta: sch.short_desc_ta,
    official_url: sch.official_url,
    source_reference: sch.source_reference || "",
    status: sch.status,
    last_verified_date: sch.last_verified_date || sch.verification_date || "",
  };
}

export async function GET(req: NextRequest) {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  const limit = await checkRateLimit(`admin_export:${auth.admin.uid}`, 20, 60 * 1000);
  if (!limit.success) {
    return apiError(
      `Export rate limit reached. Please wait ${limit.resetInSeconds} seconds.`,
      "RATE_LIMIT_EXCEEDED",
      429
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const formatParsed = exportFormatSchema.safeParse(
      (searchParams.get("format") || "csv").toLowerCase()
    );
    const resourceParsed = exportResourceSchema.safeParse(
      (searchParams.get("resource") || "services").toLowerCase()
    );

    if (!formatParsed.success) {
      return apiError("Unsupported export format. Use csv or json.", "BAD_REQUEST", 400);
    }
    if (!resourceParsed.success) {
      return apiError(
        "Unsupported export resource. Use services, schemes, or all.",
        "BAD_REQUEST",
        400
      );
    }

    const format = formatParsed.data;
    const resource = resourceParsed.data;
    // EDITOR may export only published records; ADMIN and SUPER_ADMIN may export full workflow catalog
    const onlyPublished = auth.admin.role === "EDITOR";

    const [servicesRes, schemes] = await Promise.all([
      resource === "services" || resource === "all"
        ? ServiceRepository.list({ pageSize: 2000, onlyPublished })
        : Promise.resolve({ services: [] as GovernmentService[] }),
      resource === "schemes" || resource === "all"
        ? SchemeRepository.list(undefined, undefined, onlyPublished)
        : Promise.resolve([] as GovernmentScheme[]),
    ]);

    const services = servicesRes.services;
    const dateStamp = new Date().toISOString().slice(0, 10);

    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "VERIFY",
      collectionName: "export",
      documentId: `${resource}-${format}`,
      details: `Exported ${resource} as ${format} (onlyPublished=${onlyPublished}, services=${services.length}, schemes=${schemes.length})`,
      actionResult: "SUCCESS",
    });

    if (format === "json") {
      const safeServices = services.map(minimizeServiceExport);
      const safeSchemes = schemes.map(minimizeSchemeExport);
      const payload =
        resource === "schemes"
          ? safeSchemes
          : resource === "all"
          ? { exportedAt: new Date().toISOString(), services: safeServices, schemes: safeSchemes }
          : safeServices;

      return new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="makkal-ai-${resource}-${dateStamp}.json"`,
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }

    const headers = [
      "ID",
      "Type",
      "Slug",
      "Title (EN)",
      "Title (TA)",
      "Department",
      "Category",
      "Fee",
      "Official URL",
      "Source Reference",
      "Status",
      "Last Verified Date",
    ];

    const rows: string[][] = [];
    if (resource === "services" || resource === "all") {
      for (const s of services) {
        rows.push([
          s.id,
          "service",
          s.slug,
          s.title_en,
          s.title_ta,
          s.department_en,
          s.category_en || s.category_id,
          s.fee_en || String(s.fee_amount),
          s.official_url,
          s.source_reference || "",
          s.status,
          s.last_verified_date || s.verification_date || "",
        ]);
      }
    }
    if (resource === "schemes" || resource === "all") {
      for (const sch of schemes) {
        rows.push([
          sch.id,
          "scheme",
          sch.slug,
          sch.title_en,
          sch.title_ta,
          sch.department_en,
          "Welfare Scheme",
          sch.benefit_en,
          sch.official_url,
          sch.source_reference || "",
          sch.status,
          sch.last_verified_date || sch.verification_date || "",
        ]);
      }
    }

    const csvLines = [
      headers.map((h) => formatCsvField(h)).join(","),
      ...rows.map((r) => r.map((cell) => formatCsvField(cell)).join(",")),
    ];

    // UTF-8 BOM ensures Excel renders Tamil characters cleanly alongside DDE protection
    const csvBody = "\uFEFF" + csvLines.join("\r\n");

    return new Response(csvBody, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="makkal-ai-${resource}-${dateStamp}.csv"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err: any) {
    return apiServerError("Failed to export catalog", err?.message);
  }
}
