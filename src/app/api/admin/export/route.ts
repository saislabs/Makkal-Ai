import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { authorizeAdmin } from "@/lib/security/admin-guard";
import { formatCsvField } from "@/lib/security/sanitize";
import { apiError, apiServerError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "csv").toLowerCase();
    const resource = (searchParams.get("resource") || "services").toLowerCase();

    if (format !== "csv" && format !== "json") {
      return apiError("Unsupported export format. Use csv or json.", "BAD_REQUEST", 400);
    }

    const [{ services }, schemes] = await Promise.all([
      ServiceRepository.list({ pageSize: 2000, onlyPublished: false }),
      SchemeRepository.list(undefined, undefined, false),
    ]);

    if (format === "json") {
      const payload =
        resource === "schemes"
          ? schemes
          : resource === "all"
          ? { exportedAt: new Date().toISOString(), services, schemes }
          : services;

      return new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="makkal-ai-${resource}-${new Date().toISOString().slice(0, 10)}.json"`,
          "Cache-Control": "no-store",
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
        "Content-Disposition": `attachment; filename="makkal-ai-${resource}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    return apiServerError("Failed to export catalog", err?.message);
  }
}
