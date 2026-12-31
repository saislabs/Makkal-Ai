import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { adminStorage } from "@/lib/firebase/admin";
import { bulkImportPayloadSchema, canonical26ImportRowSchema } from "@/lib/validations/schemas";
import { GovernmentService, DocumentRequirement, ApplicationStep } from "@/types/service";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";
import {
  MAX_IMPORT_ROWS,
  checkAllCellsForFormulaInjection,
  mapCategoryToCatalogId,
} from "@/lib/excel/import-utils";
import {
  isInformationalSentinel,
  validateApplicationMode,
  validateOptionalOrSentinelUrl,
} from "@/lib/excel/schema-26";
import { makeConciseStepTitle, splitProcedureSteps } from "@/lib/services/step-utils";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function splitMultilineOrSemicolon(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => sanitizeText(v)).filter(Boolean);
  }
  if (!input || typeof input !== "string") return [];
  return input
    .split(/[;\n]+/)
    .map((s) => sanitizeText(s).replace(/^\d+[.)]\s*/, "").replace(/^[-•]\s*/, "").trim())
    .filter((s) => s.length > 0);
}

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const batches = await ServiceRepository.listImportBatches(25);
    return apiSuccess(batches, "Import history retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve import history", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "EDITOR", bulkImportPayloadSchema);
  if (guard.error) return guard.error;
  const { admin, data: payload } = guard;

  try {
    const rows = payload.services;
    const customBatchId = payload.batchId || `batch-${Date.now()}`;
    const initialStatus = payload.initialStatus === "draft" ? "draft" : "pending_verification";

    if (rows.length > MAX_IMPORT_ROWS) {
      return apiError(
        `Import exceeds limit of ${MAX_IMPORT_ROWS} services per batch.`,
        "ROW_LIMIT_EXCEEDED",
        400
      );
    }

    const rowErrors: Array<{ row: number; errors: string[] }> = [];
    const normalizedRows: Array<ReturnType<typeof canonical26ImportRowSchema.parse>> = [];
    const candidateTitles: string[] = [];
    const candidateServiceIds: string[] = [];
    const seenIdsInBatch = new Set<string>();
    const seenEnInBatch = new Set<string>();
    const seenTaInBatch = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const raw = (rows[i] || {}) as Record<string, unknown>;
      const officialCheck = validateOptionalOrSentinelUrl(raw.official_url);
      const sourceCheck = validateOptionalOrSentinelUrl(raw.source_url);
      const docPdfCheck = validateOptionalOrSentinelUrl(raw.official_document_url);
      const modeCheck = validateApplicationMode(raw.application_mode);

      const candidate = {
        timestamp: sanitizeText(raw.timestamp),
        service_id: sanitizeText(raw.service_id),
        service_type: sanitizeText(raw.service_type),
        title_en: sanitizeText(raw.title_en),
        title_ta: sanitizeText(raw.title_ta),
        short_desc_en: sanitizeText(raw.short_desc_en),
        short_desc_ta: sanitizeText(raw.short_desc_ta),
        category: sanitizeText(raw.category),
        department: sanitizeText(raw.department),
        eligibility_en: sanitizeText(raw.eligibility_en ?? raw.eligibility),
        eligibility_ta: sanitizeText(raw.eligibility_ta),
        required_documents_en: sanitizeText(raw.required_documents_en ?? raw.required_documents),
        required_documents_ta: sanitizeText(raw.required_documents_ta),
        application_steps_en: sanitizeText(raw.application_steps_en ?? raw.application_steps),
        application_steps_ta: sanitizeText(raw.application_steps_ta),
        application_mode: modeCheck.value,
        official_url: officialCheck.valid ? officialCheck.value : sanitizeText(raw.official_url),
        source_url: sourceCheck.valid ? sourceCheck.value : sanitizeText(raw.source_url),
        fee: typeof raw.fee === "number" ? Math.max(0, raw.fee) : sanitizeText(raw.fee),
        processing_time: sanitizeText(raw.processing_time),
        helpline_number: sanitizeText(raw.helpline_number),
        district_availability: sanitizeText(raw.district_availability),
        benefits: sanitizeText(raw.benefits),
        age_criteria: sanitizeText(raw.age_criteria),
        income_criteria: sanitizeText(raw.income_criteria),
        official_document_url: docPdfCheck.valid
          ? docPdfCheck.value
          : sanitizeText(raw.official_document_url),
      };

      const formulaCols = checkAllCellsForFormulaInjection(candidate);
      const parsed = canonical26ImportRowSchema.safeParse(candidate);
      const errs: string[] = [];

      if (formulaCols.length > 0) {
        errs.push(`Formula prefix rejected in: ${formulaCols.join(", ")}`);
      }
      if (!officialCheck.valid && officialCheck.rejectedReason) {
        errs.push(officialCheck.rejectedReason);
      }
      if (!sourceCheck.valid && sourceCheck.rejectedReason) {
        errs.push(sourceCheck.rejectedReason);
      }
      if (!docPdfCheck.valid && docPdfCheck.rejectedReason) {
        errs.push(docPdfCheck.rejectedReason);
      }
      if (!modeCheck.valid && modeCheck.reason) {
        errs.push(modeCheck.reason);
      }

      const normId = candidate.service_id.trim().toLowerCase();
      const normEn = candidate.title_en.trim().toLowerCase();
      const normTa = candidate.title_ta.trim().toLowerCase();

      if (normId && seenIdsInBatch.has(normId)) {
        errs.push(`Duplicate Service ID within batch: ${candidate.service_id}`);
      }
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
        seenIdsInBatch.add(normId);
        seenEnInBatch.add(normEn);
        seenTaInBatch.add(normTa);
        normalizedRows.push(parsed.data);
        candidateServiceIds.push(parsed.data.service_id);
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
    const dupCheck = await ServiceRepository.findExistingDuplicates(
      candidateTitles,
      candidateServiceIds
    );
    if (dupCheck.duplicateServiceIds.length > 0 || dupCheck.duplicateTitles.length > 0) {
      const msgParts: string[] = [];
      if (dupCheck.duplicateServiceIds.length > 0) {
        msgParts.push(`Service ID(s): ${dupCheck.duplicateServiceIds.slice(0, 5).join(", ")}`);
      }
      if (dupCheck.duplicateTitles.length > 0) {
        msgParts.push(`Title(s): ${dupCheck.duplicateTitles.slice(0, 5).join(", ")}`);
      }
      return apiError(
        `Duplicate service record(s) detected (${msgParts.join("; ")})`,
        "DUPLICATE_SERVICE",
        409,
        dupCheck
      );
    }

    const today = new Date().toISOString().split("T")[0];
    const preparedServices: Omit<GovernmentService, "id">[] = normalizedRows.map((r, idx) => {
      const baseSlug = slugify(r.title_en) || slugify(r.service_id) || `service-${Date.now()}-${idx + 1}`;
      const uniqueSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

      // Preserve exact bilingual arrays without inventing missing data
      const eligibilityEnList = splitMultilineOrSemicolon(r.eligibility_en);
      const eligibilityTaList = splitMultilineOrSemicolon(r.eligibility_ta);

      const docEnStrings = splitMultilineOrSemicolon(r.required_documents_en);
      const docTaStrings = splitMultilineOrSemicolon(r.required_documents_ta);
      const maxDocs = Math.max(docEnStrings.length, docTaStrings.length);
      const docs: DocumentRequirement[] = [];
      for (let dIdx = 0; dIdx < maxDocs; dIdx++) {
        const enName = docEnStrings[dIdx] || docTaStrings[dIdx] || "";
        const taName = docTaStrings[dIdx] || docEnStrings[dIdx] || "";
        docs.push({
          id: `doc-${idx + 1}-${dIdx + 1}`,
          name_en: enName,
          name_ta: taName,
          mandatory: !isInformationalSentinel(enName),
          description_en: "",
          description_ta: "",
        });
      }

      const stepEnStrings = splitProcedureSteps(r.application_steps_en);
      const stepTaStrings = splitProcedureSteps(r.application_steps_ta);
      const maxSteps = Math.max(stepEnStrings.length, stepTaStrings.length);
      const steps: ApplicationStep[] = [];
      const isOnlineMode =
        !/^offline$/i.test(r.application_mode || "") &&
        !isInformationalSentinel(r.application_mode || "");
      const safeStepUrl =
        r.official_url && !isInformationalSentinel(r.official_url) ? r.official_url : undefined;

      for (let sIdx = 0; sIdx < maxSteps; sIdx++) {
        const enStep = stepEnStrings[sIdx] || stepTaStrings[sIdx] || "";
        const taStep = stepTaStrings[sIdx] || stepEnStrings[sIdx] || "";
        const isOfflineStep = /\b(?:offline|vao|taluk|camp|in-person|counter)\b/i.test(enStep);
        const stepOnline = isOnlineMode && !isOfflineStep;
        steps.push({
          step: sIdx + 1,
          title_en: makeConciseStepTitle(enStep, 72),
          title_ta: makeConciseStepTitle(taStep, 84),
          desc_en: enStep,
          desc_ta: taStep,
          is_online: stepOnline,
          ...(sIdx === 0 && stepOnline && safeStepUrl ? { action_url: safeStepUrl } : {}),
        });
      }

      const rawFeeStr = typeof r.fee === "number" ? String(r.fee) : String(r.fee || "").trim();
      const feeNum =
        typeof r.fee === "number"
          ? r.fee
          : isInformationalSentinel(rawFeeStr) || !rawFeeStr
          ? 0
          : Math.max(0, Number(rawFeeStr.replace(/[^0-9.]/g, "")) || 0);

      const feeLabel =
        rawFeeStr && (isInformationalSentinel(rawFeeStr) || /[a-zA-Z₹]/.test(rawFeeStr))
          ? rawFeeStr
          : rawFeeStr
          ? feeNum === 0
            ? "Free"
            : `₹${feeNum}`
          : "";

      return {
        service_id: r.service_id,
        service_type: r.service_type,
        slug: uniqueSlug,
        title_en: r.title_en,
        title_ta: r.title_ta,
        department_en: r.department,
        department_ta: r.department,
        category_id: mapCategoryToCatalogId(r.category),
        category_en: r.category,
        category_ta: r.category,
        short_desc_en: r.short_desc_en || "",
        short_desc_ta: r.short_desc_ta || "",
        detailed_desc_en: r.short_desc_en || "",
        detailed_desc_ta: r.short_desc_ta || "",
        eligibility_en: eligibilityEnList,
        eligibility_ta: eligibilityTaList,
        required_documents: docs,
        steps,
        application_mode: r.application_mode || "",
        fee_amount: feeNum,
        fee_en: feeLabel,
        fee_ta: feeLabel,
        processing_time_en: r.processing_time || "",
        processing_time_ta: r.processing_time || "",
        helpline_number: r.helpline_number || "",
        district_availability: r.district_availability || "",
        benefits: r.benefits || "",
        age_criteria: r.age_criteria || "",
        income_criteria: r.income_criteria || "",
        official_url: r.official_url || "",
        official_document_url: r.official_document_url || "",
        portal_name_en: r.department,
        portal_name_ta: r.department,
        verification_date: today,
        last_verified_date: today,
        verified_by: initialStatus === "draft" ? "Draft Import" : "Pending Verification",
        created_by: admin.email,
        source_reference: r.source_url || "",
        source_url: r.source_url || "",
        source_timestamp: r.timestamp || new Date().toISOString(),
        status: initialStatus,
        is_popular: false,
        icon_name: "FileText",
      };
    });

    if (adminStorage) {
      try {
        const archiveRef = adminStorage.bucket().file(`admin_imports/${customBatchId}.json`);
        await archiveRef.save(
          JSON.stringify({
            batchId: customBatchId,
            fileName: payload.fileName || "spreadsheet_import",
            initialStatus,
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
      admin.uid,
      {
        fileName: payload.fileName,
        initialStatus,
      }
    );

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
    return apiSuccess(
      {
        importedCount: result.importedCount,
        batchId: customBatchId,
        initialStatus,
        services: result.services,
      },
      `Successfully imported ${result.importedCount} services as ${initialStatus.replace("_", " ")}`,
      { total: result.importedCount },
      201
    );
  } catch (err: any) {
    return apiServerError("Failed to commit bulk import", err?.message);
  }
}
