import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { bulkImportRowSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { authorizeAdmin } from "@/lib/security/admin-guard";
import { sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";
import {
  ALLOWED_IMPORT_EXTENSIONS,
  MAX_IMPORT_FILE_SIZE_BYTES,
  MAX_IMPORT_ROWS,
  checkAllCellsForFormulaInjection,
  readSpreadsheetRows,
  sanitizeImportSourceField,
  validateSpreadsheetMagicBytes,
} from "@/lib/excel/import-utils";

interface NormalizedRow {
  row_id: string;
  row_number: number;
  title_en: string;
  title_ta: string;
  short_desc_en: string;
  short_desc_ta: string;
  category: string;
  department: string;
  eligibility: string;
  required_documents: string;
  application_steps: string;
  fee: string | number;
  official_url: string;
  source_url: string;
  verification_date: string;
  status: "valid" | "invalid" | "duplicate";
  errors: string[];
  isDuplicate: boolean;
  duplicateReason?: string;
}

function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findValue(rowObj: Record<string, any>, possibleKeys: string[]): any {
  const normKeys = possibleKeys.map(normalizeKey);
  for (const [key, value] of Object.entries(rowObj)) {
    const k = normalizeKey(key);
    if (normKeys.includes(k) && value !== undefined && value !== null) {
      return typeof value === "string" ? value.trim() : value;
    }
  }
  return "";
}

export async function POST(req: NextRequest) {
  // 1. CSRF Origin Verification
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  // 2. Authorization Verification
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
      const arrayBuffer = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
    } else {
      let body: any;
      try {
        body = await req.json();
      } catch {
        return apiError("Invalid JSON request body", "INVALID_JSON", 400);
      }
      if (typeof body?.fileBase64 === "string") {
        // Guard decoded size before allocating large Buffer (max 5MB file => ~7MB base64)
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

    // 3. Strict File Extension & Magic-Byte Signature Validation
    const ext = "." + (fileName.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_IMPORT_EXTENSIONS.includes(ext as any)) {
      return apiError(
        `Unsupported file type '${ext}'. Only .xlsx and .csv files are permitted.`,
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

    // 5. Parse Spreadsheet safely (Tamil UTF-8/UTF-16 BOM normalized, macros & formulas disabled)
    let rawRows: Record<string, string | number>[] = [];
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
    } catch {
      return apiError(
        "Could not read spreadsheet. Please ensure it is an uncorrupted and password-free .xlsx or .csv file.",
        "PARSE_ERROR",
        422
      );
    }

    if (rawRows.length === 0) {
      return apiError("The spreadsheet has no data rows", "NO_ROWS", 422);
    }

    // 6. Max Row Count Limit (Max 500 rows)
    if (rawRows.length > MAX_IMPORT_ROWS) {
      return apiError(
        `File contains ${rawRows.length} rows, which exceeds the maximum limit of ${MAX_IMPORT_ROWS} rows per import batch.`,
        "TOO_MANY_ROWS",
        400
      );
    }

    const detectedHeaders = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];

    // Extract, normalize, and sanitize each row
    const extractedTitles: string[] = [];
    const intermediateRows: (Omit<
      NormalizedRow,
      "status" | "errors" | "isDuplicate" | "duplicateReason"
    > & { formulaErrors: string[]; sourceSchemeRejected: boolean })[] = [];

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];

      const rawTitleEn = findValue(row, [
        "Service Name (English)",
        "service_name_en",
        "title_en",
        "ServiceNameEnglish",
        "ServiceName",
        "Title (English)",
      ]);
      const rawTitleTa = findValue(row, [
        "Service Name (Tamil)",
        "service_name_ta",
        "title_ta",
        "ServiceNameTamil",
        "Title (Tamil)",
      ]);
      const rawShortDescEn = findValue(row, [
        "Description (English)",
        "short_desc_en",
        "description_en",
        "DescriptionEnglish",
        "Description",
        "Summary (English)",
      ]);
      const rawShortDescTa = findValue(row, [
        "Description (Tamil)",
        "short_desc_ta",
        "description_ta",
        "DescriptionTamil",
        "Summary (Tamil)",
      ]);

      const title_en = sanitizeText(rawTitleEn);
      const title_ta = sanitizeText(rawTitleTa);
      const short_desc_en = sanitizeText(rawShortDescEn);
      const short_desc_ta = sanitizeText(rawShortDescTa);

      const category = sanitizeText(
        findValue(row, [
          "Category",
          "category",
          "category_id",
          "category_en",
          "Department Category",
        ])
      );
      const department = sanitizeText(
        findValue(row, [
          "Department",
          "department",
          "department_en",
          "Ministry",
        ])
      );
      const eligibility = sanitizeText(
        findValue(row, [
          "Eligibility",
          "eligibility",
          "eligibility_en",
          "Eligibility Criteria",
        ])
      );
      const required_documents = sanitizeText(
        findValue(row, [
          "Required Documents",
          "required_documents",
          "documents",
          "RequiredDocuments",
        ])
      );
      const application_steps = sanitizeText(
        findValue(row, [
          "Application Steps",
          "application_steps",
          "steps",
          "Procedure",
        ])
      );

      const feeRaw = findValue(row, [
        "Application Fee",
        "fee",
        "fee_amount",
        "Fee",
      ]);
      const fee =
        typeof feeRaw === "number"
          ? Math.max(0, feeRaw)
          : Math.max(
              0,
              Number(String(feeRaw).replace(/[^0-9.]/g, "")) || 0
            );

      const rawOfficialUrl = String(
        findValue(row, [
          "Official Website URL",
          "official_url",
          "official_website_url",
          "Website URL",
          "Portal URL",
        ])
      );
      const official_url = sanitizeUrl(rawOfficialUrl) || "";

      const rawSourceUrl = String(
        findValue(row, [
          "Official Source URL",
          "source_url",
          "source_reference",
          "OfficialSourceURL",
          "Gazette URL",
        ])
      );
      const sourceCheck = sanitizeImportSourceField(rawSourceUrl);
      const source_url = sourceCheck.value;

      const verification_date = sanitizeText(
        findValue(row, [
          "Last Verified Date",
          "verification_date",
          "last_verified_date",
          "Verified Date",
        ])
      );

      if (
        !title_en &&
        !title_ta &&
        !short_desc_en &&
        !official_url &&
        !department
      ) {
        continue;
      }

      if (title_en) {
        extractedTitles.push(title_en);
      }
      if (title_ta) {
        extractedTitles.push(title_ta);
      }

      const formulaErrors = checkAllCellsForFormulaInjection({
        title_en,
        title_ta,
        short_desc_en,
        short_desc_ta,
        category,
        department,
        eligibility,
        required_documents,
        application_steps,
        source_url: rawSourceUrl,
        verification_date,
      });

      intermediateRows.push({
        row_id: `row-${i + 1}-${Math.random().toString(36).substring(2, 7)}`,
        row_number: i + 2,
        title_en,
        title_ta,
        short_desc_en,
        short_desc_ta,
        category,
        department,
        eligibility,
        required_documents,
        application_steps,
        fee,
        official_url,
        source_url,
        verification_date,
        formulaErrors,
        sourceSchemeRejected: sourceCheck.rejectedScheme,
      });
    }

    if (intermediateRows.length === 0) {
      return apiError(
        "No valid rows could be identified in the file",
        "NO_ROWS",
        422
      );
    }

    // 7. Check Duplicates against Database
    const { duplicateTitles } = await ServiceRepository.findExistingDuplicates(
      extractedTitles
    );
    const existingDuplicatesSet = new Set(
      duplicateTitles.map((t) => t.toLowerCase().trim())
    );

    // Track internal file duplicates
    const seenTitlesInFile = new Map<string, number>();

    const normalizedRows: NormalizedRow[] = [];
    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;

    for (const r of intermediateRows) {
      const errors: string[] = [];
      const titleLower = r.title_en.toLowerCase().trim();

      let isDuplicate = false;
      let duplicateReason: string | undefined;

      if (existingDuplicatesSet.has(titleLower)) {
        isDuplicate = true;
        duplicateReason = `A service with the title "${r.title_en}" already exists in the catalog.`;
      } else if (seenTitlesInFile.has(titleLower)) {
        isDuplicate = true;
        duplicateReason = `Duplicate title in uploaded file (appears also in row ${seenTitlesInFile.get(
          titleLower
        )})`;
      } else if (titleLower) {
        seenTitlesInFile.set(titleLower, r.row_number);
      }

      if (!r.official_url) {
        errors.push(
          "Valid official website URL using http:// or https:// required"
        );
      }
      if (r.sourceSchemeRejected) {
        errors.push("Official Source URL contains an unsafe or unsupported URI scheme");
      }
      if (r.formulaErrors.length > 0) {
        errors.push(
          `Spreadsheet formula characters not allowed in: ${r.formulaErrors.join(", ")}`
        );
      }

      // Schema validation
      const validation = bulkImportRowSchema.safeParse({
        title_en: r.title_en,
        title_ta: r.title_ta,
        short_desc_en: r.short_desc_en,
        short_desc_ta: r.short_desc_ta,
        category: r.category,
        department: r.department,
        eligibility: r.eligibility,
        required_documents: r.required_documents,
        application_steps: r.application_steps,
        fee: r.fee,
        official_url: r.official_url,
        source_url: r.source_url,
        verification_date: r.verification_date,
      });

      if (!validation.success) {
        for (const issue of validation.error.issues) {
          if (!errors.some((e) => e.includes(issue.message))) {
            errors.push(`${issue.path.join(".")}: ${issue.message}`);
          }
        }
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
        status,
        errors,
        isDuplicate,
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
        },
        fileName,
        detectedHeaders,
        rows: normalizedRows,
      },
      "File parsed and validated successfully"
    );
  } catch (err: any) {
    return apiServerError("Failed to process Excel file preview", err?.message);
  }
}
