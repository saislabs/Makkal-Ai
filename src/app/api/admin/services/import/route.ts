import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { adminStorage } from "@/lib/firebase/admin";
import { bulkImportPayloadSchema, bulkImportRowSchema } from "@/lib/validations/schemas";
import { GovernmentService, DocumentRequirement, ApplicationStep } from "@/types/service";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";
import {
  MAX_IMPORT_ROWS,
  checkAllCellsForFormulaInjection,
  mapCategoryToCatalogId,
  sanitizeImportSourceField,
} from "@/lib/excel/import-utils";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseList(input: unknown): string[] {
  if (Array.isArray(input)) return input.map((v) => sanitizeText(v)).filter(Boolean);
  if (!input || typeof input !== "string") return [];
  return input
    .split(/[;\n]/)
    .map((s) => sanitizeText(s).replace(/^[\d.-]+\s*/, ""))
    .filter((s) => s.length > 0);
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "EDITOR", bulkImportPayloadSchema);
  if (guard.error) return guard.error;
  const { admin, data: payload } = guard;

  try {
    const rows = payload.services;
    const customBatchId = payload.batchId || `batch-${Date.now()}`;

    if (rows.length > MAX_IMPORT_ROWS) {
      return apiError(
        `Import exceeds limit of ${MAX_IMPORT_ROWS} services per batch.`,
        "ROW_LIMIT_EXCEEDED",
        400
      );
    }

    const rowErrors: Array<{ row: number; errors: string[] }> = [];
    const normalizedRows: any[] = [];
    const candidateTitles: string[] = [];
    const seenEnInBatch = new Set<string>();
    const seenTaInBatch = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const raw = (rows[i] || {}) as Record<string, unknown>;
      const sourceCheck = sanitizeImportSourceField(raw.source_url);
      const sanitizedOfficialUrl = sanitizeUrl(raw.official_url) || "";

      const candidate = {
        title_en: sanitizeText(raw.title_en),
        title_ta: sanitizeText(raw.title_ta),
        short_desc_en: sanitizeText(raw.short_desc_en),
        short_desc_ta: sanitizeText(raw.short_desc_ta),
        detailed_desc_en: sanitizeText(raw.detailed_desc_en) || undefined,
        detailed_desc_ta: sanitizeText(raw.detailed_desc_ta) || undefined,
        category: sanitizeText(raw.category),
        department: sanitizeText(raw.department),
        eligibility: sanitizeText(raw.eligibility) || undefined,
        required_documents: sanitizeText(raw.required_documents) || undefined,
        application_steps: sanitizeText(raw.application_steps) || undefined,
        fee: typeof raw.fee === "number" ? Math.max(0, raw.fee) : sanitizeText(raw.fee),
        official_url: sanitizedOfficialUrl,
        source_url: sourceCheck.value,
        verification_date: sanitizeText(raw.verification_date) || undefined,
      };

      const formulaCols = checkAllCellsForFormulaInjection(candidate);
      const parsed = bulkImportRowSchema.safeParse(candidate);
      const errs: string[] = [];
      if (formulaCols.length > 0) {
        errs.push(`Formula prefix rejected in: ${formulaCols.join(", ")}`);
      }
      if (sourceCheck.rejectedScheme) {
        errs.push("Unsupported URI scheme in source_url");
      }
      const normEn = candidate.title_en.trim().toLowerCase();
      const normTa = candidate.title_ta.trim().toLowerCase();
      if (normEn && seenEnInBatch.has(normEn)) {
        errs.push(`Duplicate English service title within batch: ${candidate.title_en}`);
      }
      if (normTa && seenTaInBatch.has(normTa)) {
        errs.push(`Duplicate Tamil service title within batch: ${candidate.title_ta}`);
      }
      if (!parsed.success) {
        errs.push(...parsed.error.issues.map((iss) => iss.message));
      }

      if (errs.length > 0 || !parsed.success) {
        rowErrors.push({ row: i + 1, errors: errs });
      } else {
        seenEnInBatch.add(normEn);
        seenTaInBatch.add(normTa);
        normalizedRows.push(parsed.data);
        candidateTitles.push(parsed.data.title_en, parsed.data.title_ta);
      }
    }

    if (rowErrors.length > 0) {
      return apiError(
        `Server-side validation failed for ${rowErrors.length} row(s).`,
        "VALIDATION_ERROR",
        422,
        rowErrors
      );
    }

    // Re-check duplicates on the server before committing
    const dupCheck = await ServiceRepository.findExistingDuplicates(candidateTitles);
    if (dupCheck.duplicateTitles.length > 0) {
      return apiError(
        `Duplicate service title(s) detected: ${dupCheck.duplicateTitles.slice(0, 5).join(", ")}`,
        "DUPLICATE_SERVICE",
        409,
        dupCheck
      );
    }

    const today = new Date().toISOString().split("T")[0];
    const preparedServices: Omit<GovernmentService, "id">[] = normalizedRows.map((r, idx) => {
      const baseSlug = slugify(r.title_en) || `service-${Date.now()}-${idx + 1}`;
      const uniqueSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

      const eligibilityList = parseList(r.eligibility);
      if (eligibilityList.length === 0) {
        eligibilityList.push("Permanent resident of Tamil Nadu");
      }

      const docStrings = parseList(r.required_documents);
      const docs: DocumentRequirement[] =
        docStrings.length > 0
          ? docStrings.map((doc, dIdx) => ({
              id: `doc-${idx + 1}-${dIdx + 1}`,
              name_en: doc,
              name_ta: doc,
              mandatory: true,
              description_en: `Required supporting document: ${doc}`,
              description_ta: `சரிபார்ப்பிற்கு தேவையான ஆவணம்: ${doc}`,
            }))
          : [
              {
                id: `doc-${idx + 1}-1`,
                name_en: "Aadhaar Card",
                name_ta: "ஆதார் அட்டை",
                mandatory: true,
                description_en: "Identity and Address Proof",
                description_ta: "அடையாள மற்றும் முகவரிச் சான்று",
              },
            ];

      const stepStrings = parseList(r.application_steps);
      const steps: ApplicationStep[] =
        stepStrings.length > 0
          ? stepStrings.map((step, sIdx) => ({
              step: sIdx + 1,
              title_en: step.slice(0, 60),
              title_ta: step.slice(0, 60),
              desc_en: step,
              desc_ta: step,
              is_online: true,
              action_url: r.official_url,
            }))
          : [
              {
                step: 1,
                title_en: "Access Official Portal",
                title_ta: "அதிகாரப்பூர்வ தளத்தை அணுகவும்",
                desc_en: "Open the designated official application portal.",
                desc_ta: "குறிப்பிடப்பட்ட இணையதளத்திற்கு செல்லவும்.",
                is_online: true,
                action_url: r.official_url,
              },
            ];

      const feeNum =
        typeof r.fee === "number"
          ? r.fee
          : Math.max(0, Number(String(r.fee).replace(/[^0-9.]/g, "")) || 0);

      return {
        slug: uniqueSlug,
        title_en: r.title_en,
        title_ta: r.title_ta,
        department_en: r.department,
        department_ta: r.department,
        category_id: mapCategoryToCatalogId(r.category),
        category_en: r.category,
        category_ta: r.category,
        short_desc_en: r.short_desc_en,
        short_desc_ta: r.short_desc_ta,
        detailed_desc_en: r.detailed_desc_en || r.short_desc_en,
        detailed_desc_ta: r.detailed_desc_ta || r.short_desc_ta,
        eligibility_en: eligibilityList,
        eligibility_ta: eligibilityList,
        required_documents: docs,
        steps,
        fee_amount: feeNum,
        fee_en: feeNum === 0 ? "Free" : `₹${feeNum}`,
        fee_ta: feeNum === 0 ? "இலவசம்" : `₹${feeNum}`,
        processing_time_en: "7 - 15 Working Days",
        processing_time_ta: "7 - 15 வேலை நாட்கள்",
        official_url: r.official_url,
        portal_name_en: r.department,
        portal_name_ta: r.department,
        verification_date: r.verification_date || today,
        last_verified_date: r.verification_date || today,
        verified_by: "Pending Verification",
        created_by: admin.email,
        source_reference: r.source_url,
        source_url: r.source_url,
        status: "pending_verification",
        is_popular: false,
        icon_name: "FileText",
      };
    });

    // Archive private audit copy to Firebase Storage admin_imports/ when available
    if (adminStorage) {
      try {
        const archiveRef = adminStorage.bucket().file(`admin_imports/${customBatchId}.json`);
        await archiveRef.save(
          JSON.stringify({
            batchId: customBatchId,
            importedBy: admin.uid,
            importedAt: new Date().toISOString(),
            count: preparedServices.length,
            rows: normalizedRows,
          }),
          { metadata: { contentType: "application/json" } }
        );
      } catch (err) {
        console.warn("[Bulk Import] Private storage archive warning:", err);
      }
    }

    const result = await ServiceRepository.importBatch(
      preparedServices,
      admin.email,
      customBatchId,
      admin.uid
    );

    return apiSuccess(
      {
        importedCount: result.importedCount,
        batchId: customBatchId,
        services: result.services,
      },
      `Successfully imported ${result.importedCount} services in pending verification status`,
      { total: result.importedCount },
      201
    );
  } catch (err: any) {
    return apiServerError("Failed to commit bulk import", err?.message);
  }
}
