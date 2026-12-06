import { NextRequest } from "next/server";
import { z } from "zod";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { authorizeAdmin, validateDocId } from "@/lib/security/admin-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { formatCsvField } from "@/lib/security/sanitize";
import { buildXlsxBuffer } from "@/lib/excel/import-utils";
import {
  CANONICAL_26_COLUMNS,
  CANONICAL_26_HEADERS,
  serviceToCanonical26Row,
} from "@/lib/excel/schema-26";
import { apiError, apiServerError } from "@/lib/api-response";
import type { GovernmentScheme, GovernmentService } from "@/types/service";

export const dynamic = "force-dynamic";

const exportFormatSchema = z.enum(["csv", "xlsx", "json"]);
const exportResourceSchema = z.enum(["services", "schemes", "all"]);
const exportStatusSchema = z.enum([
  "all",
  "published",
  "verified",
  "pending_verification",
  "draft",
  "rejected",
  "archived",
]);

function minimizeServiceExport(s: GovernmentService) {
  return {
    id: s.id,
    service_id: s.service_id || s.id,
    service_type: s.service_type || "Public Service",
    slug: s.slug,
    title_en: s.title_en,
    title_ta: s.title_ta,
    department_en: s.department_en,
    department_ta: s.department_ta,
    category_id: s.category_id,
    category_en: s.category_en,
    short_desc_en: s.short_desc_en,
    short_desc_ta: s.short_desc_ta,
    application_mode: s.application_mode || "",
    fee_amount: s.fee_amount,
    fee_en: s.fee_en,
    fee_ta: s.fee_ta,
    processing_time_en: s.processing_time_en,
    helpline_number: s.helpline_number || "",
    district_availability: s.district_availability || "",
    benefits: s.benefits || "",
    age_criteria: s.age_criteria || "",
    income_criteria: s.income_criteria || "",
    official_url: s.official_url,
    official_document_url: s.official_document_url || "",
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

function schemeToCanonical26Row(sch: GovernmentScheme): string[] {
  return [
    sch.last_verified_date || sch.verification_date || "",
    sch.id,
    "Welfare Scheme",
    sch.title_en || "",
    sch.title_ta || "",
    sch.short_desc_en || "",
    sch.short_desc_ta || "",
    "Welfare Schemes",
    sch.department_en || "",
    Array.isArray(sch.eligibility_en) ? sch.eligibility_en.join("\n") : "",
    Array.isArray(sch.eligibility_ta) ? sch.eligibility_ta.join("\n") : "",
    Array.isArray(sch.required_documents)
      ? sch.required_documents.map((d) => d.name_en).filter(Boolean).join("\n")
      : "",
    Array.isArray(sch.required_documents)
      ? sch.required_documents.map((d) => d.name_ta).filter(Boolean).join("\n")
      : "",
    "",
    "",
    "",
    sch.official_url || "",
    sch.source_reference || "",
    "Free",
    "",
    "",
    "",
    sch.benefit_en || "",
    "",
    "",
    "",
  ];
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
    const statusParsed = exportStatusSchema.safeParse(
      (searchParams.get("status") || "all").toLowerCase()
    );

    if (!formatParsed.success) {
      return apiError("Unsupported export format. Use xlsx, csv, or json.", "BAD_REQUEST", 400);
    }
    if (!resourceParsed.success) {
      return apiError(
        "Unsupported export resource. Use services, schemes, or all.",
        "BAD_REQUEST",
        400
      );
    }
    if (!statusParsed.success) {
      return apiError("Invalid status filter parameter.", "BAD_REQUEST", 400);
    }

    const format = formatParsed.data;
    const resource = resourceParsed.data;
    const statusFilter = statusParsed.data;
    const onlyVerified = searchParams.get("onlyVerified") === "true";
    const search = searchParams.get("search")?.trim() || undefined;
    const category = searchParams.get("category")?.trim() || undefined;
    const department = searchParams.get("department")?.trim() || undefined;

    const rawIds = searchParams.get("ids")?.trim() || "";
    const selectedIds = new Set<string>();
    if (rawIds) {
      const parts = rawIds.split(",").slice(0, 500);
      for (const p of parts) {
        const valid = validateDocId(p);
        if (!valid) {
          return apiError("Invalid service ID inside selection filter.", "BAD_REQUEST", 400);
        }
        selectedIds.add(valid);
      }
    }

    // EDITOR may export only published records; ADMIN and SUPER_ADMIN may export filtered workflow catalog
    const onlyPublished = auth.admin.role === "EDITOR";

    const [servicesRes, schemesRaw] = await Promise.all([
      resource === "services" || resource === "all"
        ? ServiceRepository.list({
            pageSize: 2000,
            onlyPublished,
            status: statusFilter !== "all" ? statusFilter : undefined,
            search,
            category,
            department,
          })
        : Promise.resolve({ services: [] as GovernmentService[] }),
      resource === "schemes" || resource === "all"
        ? SchemeRepository.list(search, department, onlyPublished)
        : Promise.resolve([] as GovernmentScheme[]),
    ]);

    let services = servicesRes.services;
    let schemes = schemesRaw;

    if (onlyVerified) {
      services = services.filter((s) => s.status === "verified" || s.status === "published");
      schemes = schemes.filter((sch) => sch.status === "verified" || sch.status === "published");
    }

    if (selectedIds.size > 0) {
      services = services.filter((s) => selectedIds.has(s.id));
      schemes = schemes.filter((sch) => selectedIds.has(sch.id));
    }

    const dateStamp = new Date().toISOString().slice(0, 10);

    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "VERIFY",
      collectionName: "export",
      documentId: `${resource}-${format}`,
      details: `Exported ${resource} as ${format} (status=${statusFilter}, onlyVerified=${onlyVerified}, selected=${selectedIds.size}, services=${services.length}, schemes=${schemes.length})`,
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

    const dataRows: string[][] = [];
    if (resource === "services" || resource === "all") {
      for (const s of services) {
        dataRows.push(serviceToCanonical26Row(s));
      }
    }
    if (resource === "schemes" || resource === "all") {
      for (const sch of schemes) {
        dataRows.push(schemeToCanonical26Row(sch));
      }
    }

    if (format === "xlsx") {
      const excelBuffer = await buildXlsxBuffer(
        [CANONICAL_26_HEADERS, ...dataRows],
        CANONICAL_26_COLUMNS.map((c) => ({ width: c.width }))
      );

      return new Response(new Uint8Array(excelBuffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="makkal-ai-${resource}-${dateStamp}.xlsx"`,
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }

    const csvLines = [
      CANONICAL_26_HEADERS.map((h) => formatCsvField(h)).join(","),
      ...dataRows.map((r) => r.map((cell) => formatCsvField(cell)).join(",")),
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
