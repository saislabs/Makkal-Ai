import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { canonical26ImportRowSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { authorizeAdmin } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";
import {
  ALLOWED_IMPORT_EXTENSIONS,
  MAX_IMPORT_FILE_SIZE_BYTES,
  MAX_IMPORT_ROWS,
  checkAllCellsForFormulaInjection,
  readSpreadsheetRows,
  validateSpreadsheetMagicBytes,
} from "@/lib/excel/import-utils";
import {
  analyzeColumnMapping,
  extractCanonical26Row,
  validateApplicationMode,
  validateOptionalOrSentinelUrl,
  type Canonical26RowFields,
} from "@/lib/excel/schema-26";

export interface NormalizedPreviewRow extends Canonical26RowFields {
  row_id: string;
  row_number: number;
  status: "valid" | "invalid" | "duplicate";
  errors: string[];
  missingMandatoryFields: string[];
  invalidUrlFields: string[];
  isDuplicate: boolean;
  isDuplicateServiceId: boolean;
  duplicateReason?: string;
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    let fileBuffer: Buffer | null = null;
    let fileName = "uploaded_file.xlsx";
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return apiError("No file uploaded", "FILE_REQUIRED", 400);
      }
      if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
        return apiError(
          `File exceeds maximum limit of 5MB (${Math.round(file.size / 1024 / 1024)}MB uploaded)`,
          "PAYLOAD_TOO_LARGE",
          413
        );
      }
      fileName = file.name;
      fileBuffer = Buffer.from(await file.arrayBuffer());
    } else {
      let body: any;
      try {
        body = await req.json();
      } catch {
        return apiError("Invalid JSON request body", "INVALID_JSON", 400);
      }
      if (typeof body?.fileBase64 === "string") {
        if (body.fileBase64.length > Math.ceil((MAX_IMPORT_FILE_SIZE_BYTES * 4) / 3) + 1024) {
          return apiError(
            "Base64 file payload exceeds maximum allowed size of 5MB.",
            "PAYLOAD_TOO_LARGE",
            413
          );
        }
        fileBuffer = Buffer.from(body.fileBase64, "base64");
        if (typeof body.filename === "string" && body.filename.trim()) {
          fileName = sanitizeText(body.filename).slice(0, 180) || "uploaded_file.xlsx";
        }
      } else {
        return apiError("No file payload provided", "PAYLOAD_REQUIRED", 400);
      }
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      return apiError("Uploaded file is empty", "EMPTY_FILE", 400);
    }

    const ext = "." + (fileName.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_IMPORT_EXTENSIONS.includes(ext as any)) {
      return apiError(
        `Unsupported file type '${ext}'. Only .xlsx, .xls, and .csv files are permitted.`,
        "UNSUPPORTED_FILE_TYPE",
        415
      );
    }

    if (fileBuffer.length > MAX_IMPORT_FILE_SIZE_BYTES) {
      return apiError(
        `File exceeds maximum limit of 5MB (${Math.round(fileBuffer.length / 1024 / 1024)}MB uploaded)`,
        "PAYLOAD_TOO_LARGE",
        413
      );
    }

    const magicCheck = validateSpreadsheetMagicBytes(fileBuffer, ext);
    if (!magicCheck.valid) {
      return apiError(
        magicCheck.reason || "Invalid spreadsheet file content.",
        "INVALID_FILE_SIGNATURE",
        400
      );
    }

    let rawRows: Record<string, string | number>[] = [];
    let detectedHeaders: string[] = [];
    try {
      const parsed = await readSpreadsheetRows(fileBuffer, ext);
      if (parsed.hasMacros) {
        return apiError(
          "Spreadsheets containing macros or VBA code are strictly rejected for security.",
          "MACRO_REJECTED",
          400
        );
      }
      rawRows = parsed.rows;
      detectedHeaders =
        parsed.headers.length > 0
          ? parsed.headers
          : rawRows.length > 0
          ? Object.keys(rawRows[0]!)
          : [];
    } catch {
      return apiError(
        "Could not read spreadsheet. Please ensure it is an uncorrupted and password-free .xlsx, .xls, or .csv file.",
        "PARSE_ERROR",
        422
      );
    }

    if (rawRows.length === 0) {
      return apiError("The spreadsheet has no data rows", "NO_ROWS", 422);
    }

    if (rawRows.length > MAX_IMPORT_ROWS) {
      return apiError(
        `File contains ${rawRows.length} rows, which exceeds the maximum limit of ${MAX_IMPORT_ROWS} rows per import batch.`,
        "TOO_MANY_ROWS",
        400
      );
    }

    const { columnMapping, unmappedHeaders, headerLookup } =
      analyzeColumnMapping(detectedHeaders);

    const extractedTitles: string[] = [];
    const extractedServiceIds: string[] = [];
    const intermediateRows: Array<
      Canonical26RowFields & {
        row_id: string;
        row_number: number;
        formulaErrors: string[];
      }
    > = [];

    for (let i = 0; i < rawRows.length; i++) {
      const raw = rawRows[i]!;
      const extracted = extractCanonical26Row(raw, headerLookup);

      // Skip completely blank trailing rows
      const hasAnyValue = Object.values(extracted).some((v) => String(v).trim() !== "");
      if (!hasAnyValue) continue;

      if (extracted.service_id) extractedServiceIds.push(extracted.service_id);
      if (extracted.title_en) extractedTitles.push(extracted.title_en);
      if (extracted.title_ta) extractedTitles.push(extracted.title_ta);

      const formulaErrors = checkAllCellsForFormulaInjection(extracted as unknown as Record<string, unknown>);

      intermediateRows.push({
        ...extracted,
        row_id: `row-${i + 1}-${Math.random().toString(36).substring(2, 7)}`,
        row_number: i + 2,
        formulaErrors,
      });
    }

    if (intermediateRows.length === 0) {
      return apiError("No valid rows could be identified in the file", "NO_ROWS", 422);
    }

    const { duplicateTitles, duplicateServiceIds } =
      await ServiceRepository.findExistingDuplicates(extractedTitles, extractedServiceIds);
    const existingDupTitles = new Set(duplicateTitles.map((t) => t.toLowerCase().trim()));
    const existingDupIds = new Set(duplicateServiceIds.map((id) => id.toLowerCase().trim()));

    const seenIdsInFile = new Map<string, number>();
    const seenTitlesInFile = new Map<string, number>();

    const normalizedRows: NormalizedPreviewRow[] = [];
    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;
    let duplicateServiceIdCount = 0;
    let missingMandatoryCount = 0;
    let invalidUrlCount = 0;

    for (const r of intermediateRows) {
      const errors: string[] = [];
      const missingMandatoryFields: string[] = [];
      const invalidUrlFields: string[] = [];

      if (!r.service_id) missingMandatoryFields.push("Q1. Service ID");
      if (!r.service_type) missingMandatoryFields.push("Q2. Service Type");
      if (!r.title_en) missingMandatoryFields.push("Q3. Service Title (English)");
      if (!r.title_ta) missingMandatoryFields.push("Q4. Service Title (Tamil)");
      if (!r.category) missingMandatoryFields.push("Q7. Category");
      if (!r.department) missingMandatoryFields.push("Q8. Department Name");

      if (missingMandatoryFields.length > 0) {
        missingMandatoryCount++;
        errors.push(`Missing mandatory: ${missingMandatoryFields.join(", ")}`);
      }

      const officialCheck = validateOptionalOrSentinelUrl(r.official_url);
      if (!officialCheck.valid) {
        invalidUrlFields.push("Q16. Official Application URL");
        errors.push(officialCheck.rejectedReason || "Invalid Official Application URL");
      }

      const sourceCheck = validateOptionalOrSentinelUrl(r.source_url);
      if (!sourceCheck.valid) {
        invalidUrlFields.push("Q17. Official Source URL");
        errors.push(sourceCheck.rejectedReason || "Invalid Official Source URL");
      }

      const docPdfCheck = validateOptionalOrSentinelUrl(r.official_document_url);
      if (!docPdfCheck.valid) {
        invalidUrlFields.push("Q25. Official Government Document / GO / PDF URL");
        errors.push(docPdfCheck.rejectedReason || "Invalid Official Document / PDF URL");
      }

      if (invalidUrlFields.length > 0) {
        invalidUrlCount++;
      }

      const modeCheck = validateApplicationMode(r.application_mode);
      if (!modeCheck.valid && modeCheck.reason) {
        errors.push(modeCheck.reason);
      }

      if (r.formulaErrors.length > 0) {
        errors.push(
          `Spreadsheet formula prefix rejected in: ${r.formulaErrors.join(", ")}`
        );
      }

      const schemaValidation = canonical26ImportRowSchema.safeParse({
        timestamp: r.timestamp,
        service_id: r.service_id,
        service_type: r.service_type,
        title_en: r.title_en,
        title_ta: r.title_ta,
        short_desc_en: r.short_desc_en,
        short_desc_ta: r.short_desc_ta,
        category: r.category,
        department: r.department,
        eligibility_en: r.eligibility_en,
        eligibility_ta: r.eligibility_ta,
        required_documents_en: r.required_documents_en,
        required_documents_ta: r.required_documents_ta,
        application_steps_en: r.application_steps_en,
        application_steps_ta: r.application_steps_ta,
        application_mode: r.application_mode,
        official_url: officialCheck.valid ? officialCheck.value : r.official_url,
        source_url: sourceCheck.valid ? sourceCheck.value : r.source_url,
        fee: r.fee,
        processing_time: r.processing_time,
        helpline_number: r.helpline_number,
        district_availability: r.district_availability,
        benefits: r.benefits,
        age_criteria: r.age_criteria,
        income_criteria: r.income_criteria,
        official_document_url: docPdfCheck.valid ? docPdfCheck.value : r.official_document_url,
      });

      if (!schemaValidation.success) {
        for (const issue of schemaValidation.error.issues) {
          if (!errors.some((e) => e.includes(issue.message))) {
            errors.push(`${issue.path.join(".")}: ${issue.message}`);
          }
        }
      }

      // Duplicate Service ID & Title detection (against Firestore + within sheet)
      const idLower = r.service_id.toLowerCase().trim();
      const titleLower = r.title_en.toLowerCase().trim();
      let isDuplicate = false;
      let isDuplicateServiceId = false;
      let duplicateReason: string | undefined;

      if (idLower && existingDupIds.has(idLower)) {
        isDuplicate = true;
        isDuplicateServiceId = true;
        duplicateReason = `Service ID "${r.service_id}" already exists in Firestore catalog.`;
      } else if (idLower && seenIdsInFile.has(idLower)) {
        isDuplicate = true;
        isDuplicateServiceId = true;
        duplicateReason = `Duplicate Service ID "${r.service_id}" in uploaded file (also row #${seenIdsInFile.get(idLower)}).`;
      } else if (idLower) {
        seenIdsInFile.set(idLower, r.row_number);
      }

      if (!isDuplicate && titleLower && existingDupTitles.has(titleLower)) {
        isDuplicate = true;
        duplicateReason = `Service title "${r.title_en}" already exists in catalog.`;
      } else if (!isDuplicate && titleLower && seenTitlesInFile.has(titleLower)) {
        isDuplicate = true;
        duplicateReason = `Duplicate title "${r.title_en}" in uploaded file (also row #${seenTitlesInFile.get(titleLower)}).`;
      } else if (titleLower && !seenTitlesInFile.has(titleLower)) {
        seenTitlesInFile.set(titleLower, r.row_number);
      }

      if (isDuplicateServiceId) {
        duplicateServiceIdCount++;
      }

      let status: "valid" | "invalid" | "duplicate" = "valid";
      if (errors.length > 0) {
        status = "invalid";
        invalidCount++;
      } else if (isDuplicate) {
        status = "duplicate";
        duplicateCount++;
      } else {
        status = "valid";
        validCount++;
      }

      normalizedRows.push({
        ...r,
        official_url: officialCheck.valid ? officialCheck.value : r.official_url,
        source_url: sourceCheck.valid ? sourceCheck.value : r.source_url,
        official_document_url: docPdfCheck.valid ? docPdfCheck.value : r.official_document_url,
        status,
        errors,
        missingMandatoryFields,
        invalidUrlFields,
        isDuplicate,
        isDuplicateServiceId,
        duplicateReason,
      });
    }

    return apiSuccess(
      {
        stats: {
          total: normalizedRows.length,
          valid: validCount,
          invalid: invalidCount,
          duplicate: duplicateCount,
          duplicateServiceIds: duplicateServiceIdCount,
          missingMandatory: missingMandatoryCount,
          invalidUrls: invalidUrlCount,
        },
        fileName,
        detectedHeaders,
        columnMapping,
        unmappedHeaders,
        rows: normalizedRows,
      },
      "File parsed and validated successfully"
    );
  } catch (err: any) {
    return apiServerError("Failed to process Excel file preview", err?.message);
  }
}
