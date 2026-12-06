import { sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";
import type { GovernmentService } from "@/types/service";

export interface CanonicalColumnDef {
  index: number;
  header: string;
  key: keyof Canonical26RowFields;
  required: boolean;
  aliases: string[];
  width: number;
}

export interface Canonical26RowFields {
  timestamp: string;
  service_id: string;
  service_type: string;
  title_en: string;
  title_ta: string;
  short_desc_en: string;
  short_desc_ta: string;
  category: string;
  department: string;
  eligibility_en: string;
  eligibility_ta: string;
  required_documents_en: string;
  required_documents_ta: string;
  application_steps_en: string;
  application_steps_ta: string;
  application_mode: string;
  official_url: string;
  source_url: string;
  fee: string;
  processing_time: string;
  helpline_number: string;
  district_availability: string;
  benefits: string;
  age_criteria: string;
  income_criteria: string;
  official_document_url: string;
}

/**
 * Exact 26-column MAKKAL AI Government Services Data Collection Form structure.
 * Order and names MUST be preserved strictly for templates, preview mapping, and exports.
 */
export const CANONICAL_26_COLUMNS: CanonicalColumnDef[] = [
  {
    index: 1,
    header: "Timestamp",
    key: "timestamp",
    required: false,
    aliases: ["Timestamp", "Submitted At", "source_timestamp", "Last Verified Date", "verification_date"],
    width: 22,
  },
  {
    index: 2,
    header: "Q1. Service ID",
    key: "service_id",
    required: true,
    aliases: ["Q1. Service ID", "Q1 Service ID", "Service ID", "service_id", "serviceid"],
    width: 20,
  },
  {
    index: 3,
    header: "Q2. Service Type",
    key: "service_type",
    required: true,
    aliases: ["Q2. Service Type", "Q2 Service Type", "Service Type", "service_type", "servicetype"],
    width: 22,
  },
  {
    index: 4,
    header: "Q3. Service Title (English)",
    key: "title_en",
    required: true,
    aliases: [
      "Q3. Service Title (English)",
      "Q3 Service Title (English)",
      "Service Title (English)",
      "Service Name (English)",
      "title_en",
      "service_name_en",
    ],
    width: 32,
  },
  {
    index: 5,
    header: "Q4. சேவையின் பெயர் (தமிழ்)",
    key: "title_ta",
    required: true,
    aliases: [
      "Q4. சேவையின் பெயர் (தமிழ்)",
      "Q4 சேவையின் பெயர் (தமிழ்)",
      "சேவையின் பெயர் (தமிழ்)",
      "Service Name (Tamil)",
      "Service Title (Tamil)",
      "title_ta",
      "service_name_ta",
    ],
    width: 34,
  },
  {
    index: 6,
    header: "Q5. Description (English)",
    key: "short_desc_en",
    required: false,
    aliases: ["Q5. Description (English)", "Description (English)", "short_desc_en", "description_en"],
    width: 44,
  },
  {
    index: 7,
    header: "Q6. சேவையின் விளக்கம் (தமிழ்)",
    key: "short_desc_ta",
    required: false,
    aliases: ["Q6. சேவையின் விளக்கம் (தமிழ்)", "சேவையின் விளக்கம் (தமிழ்)", "Description (Tamil)", "short_desc_ta", "description_ta"],
    width: 44,
  },
  {
    index: 8,
    header: "Q7. Category",
    key: "category",
    required: true,
    aliases: ["Q7. Category", "Category", "category", "category_en", "category_id"],
    width: 22,
  },
  {
    index: 9,
    header: "Q8. Department Name",
    key: "department",
    required: true,
    aliases: ["Q8. Department Name", "Department Name", "Department", "department", "department_en"],
    width: 36,
  },
  {
    index: 10,
    header: "Q9. Eligibility Criteria (English)",
    key: "eligibility_en",
    required: false,
    aliases: ["Q9. Eligibility Criteria (English)", "Eligibility Criteria (English)", "Eligibility", "eligibility_en"],
    width: 40,
  },
  {
    index: 11,
    header: "Q10. தகுதி விவரங்கள் (தமிழ்)",
    key: "eligibility_ta",
    required: false,
    aliases: ["Q10. தகுதி விவரங்கள் (தமிழ்)", "தகுதி விவரங்கள் (தமிழ்)", "Eligibility (Tamil)", "eligibility_ta"],
    width: 40,
  },
  {
    index: 12,
    header: "Q11. Required Documents (English)",
    key: "required_documents_en",
    required: false,
    aliases: ["Q11. Required Documents (English)", "Required Documents (English)", "Required Documents", "required_documents"],
    width: 40,
  },
  {
    index: 13,
    header: "Q12. தேவையான ஆவணங்கள் (தமிழ்)",
    key: "required_documents_ta",
    required: false,
    aliases: ["Q12. தேவையான ஆவணங்கள் (தமிழ்)", "தேவையான ஆவணங்கள் (தமிழ்)", "Required Documents (Tamil)", "required_documents_ta"],
    width: 40,
  },
  {
    index: 14,
    header: "Q13. Application Steps (English)",
    key: "application_steps_en",
    required: false,
    aliases: ["Q13. Application Steps (English)", "Application Steps (English)", "Application Steps", "application_steps"],
    width: 44,
  },
  {
    index: 15,
    header: "Q14. விண்ணப்பிக்கும் முறை (தமிழ்)",
    key: "application_steps_ta",
    required: false,
    aliases: ["Q14. விண்ணப்பிக்கும் முறை (தமிழ்)", "விண்ணப்பிக்கும் முறை (தமிழ்)", "Application Steps (Tamil)", "application_steps_ta"],
    width: 44,
  },
  {
    index: 16,
    header: "Q15. Application Mode",
    key: "application_mode",
    required: false,
    aliases: ["Q15. Application Mode", "Application Mode", "application_mode"],
    width: 22,
  },
  {
    index: 17,
    header: "Q16. Official Application URL",
    key: "official_url",
    required: false,
    aliases: [
      "Q16. Official Application URL",
      "Official Application URL",
      "Official Website URL",
      "official_url",
      "official_website_url",
    ],
    width: 34,
  },
  {
    index: 18,
    header: "Q17. Official Source URL",
    key: "source_url",
    required: false,
    aliases: ["Q17. Official Source URL", "Official Source URL", "source_url", "source_reference"],
    width: 34,
  },
  {
    index: 19,
    header: "Q18. Application Fee",
    key: "fee",
    required: false,
    aliases: ["Q18. Application Fee", "Application Fee", "fee", "fee_en", "fee_amount"],
    width: 20,
  },
  {
    index: 20,
    header: "Q19. Processing Time",
    key: "processing_time",
    required: false,
    aliases: ["Q19. Processing Time", "Processing Time", "processing_time", "processing_time_en"],
    width: 24,
  },
  {
    index: 21,
    header: "Q20. Helpline Number",
    key: "helpline_number",
    required: false,
    aliases: ["Q20. Helpline Number", "Helpline Number", "helpline_number", "helpline"],
    width: 20,
  },
  {
    index: 22,
    header: "Q21. District Availability",
    key: "district_availability",
    required: false,
    aliases: ["Q21. District Availability", "District Availability", "district_availability"],
    width: 26,
  },
  {
    index: 23,
    header: "Q22. Benefits / திட்டத்தின் பயன்கள்",
    key: "benefits",
    required: false,
    aliases: ["Q22. Benefits / திட்டத்தின் பயன்கள்", "Q22. Benefits", "Benefits", "benefits"],
    width: 38,
  },
  {
    index: 24,
    header: "Q23. Age Criteria",
    key: "age_criteria",
    required: false,
    aliases: ["Q23. Age Criteria", "Age Criteria", "age_criteria"],
    width: 22,
  },
  {
    index: 25,
    header: "Q24. Income Criteria",
    key: "income_criteria",
    required: false,
    aliases: ["Q24. Income Criteria", "Income Criteria", "income_criteria"],
    width: 24,
  },
  {
    index: 26,
    header: "Q25. Official Government Document / GO / PDF URL",
    key: "official_document_url",
    required: false,
    aliases: [
      "Q25. Official Government Document / GO / PDF URL",
      "Official Government Document / GO / PDF URL",
      "official_document_url",
      "GO URL",
      "PDF URL",
    ],
    width: 38,
  },
];

export const CANONICAL_26_HEADERS = CANONICAL_26_COLUMNS.map((c) => c.header);

const INFORMATIONAL_SENTINELS = [
  "not specified in official sources",
  "not confirmed",
  "not applicable",
  "not available",
  "n/a",
  "na",
  "none",
  "nil",
];

export function isInformationalSentinel(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase().replace(/[.]+$/g, "");
  return INFORMATIONAL_SENTINELS.includes(normalized);
}

export function validateOptionalOrSentinelUrl(raw: unknown): {
  value: string;
  valid: boolean;
  isSentinel: boolean;
  rejectedReason?: string;
} {
  const cleaned = sanitizeText(raw);
  if (!cleaned) {
    return { value: "", valid: true, isSentinel: false };
  }
  if (isInformationalSentinel(cleaned)) {
    return { value: cleaned, valid: true, isSentinel: true };
  }
  const safe = sanitizeUrl(cleaned);
  if (!safe) {
    return {
      value: cleaned,
      valid: false,
      isSentinel: false,
      rejectedReason: `Invalid URL '${cleaned.slice(0, 60)}' (expected http:// or https://, or an official state like "Not applicable.")`,
    };
  }
  return { value: safe, valid: true, isSentinel: false };
}

const VALID_APPLICATION_MODES = [
  "online",
  "offline",
  "both",
  "both (online & offline)",
  "both (online and offline)",
  "online / offline",
  "online & offline",
  "online and offline",
  "e-sevai",
  "esevai",
  "online / e-sevai",
  "online / csc",
  "csc",
  "hybrid",
];

export function validateApplicationMode(raw: unknown): {
  value: string;
  valid: boolean;
  reason?: string;
} {
  const cleaned = sanitizeText(raw);
  if (!cleaned || isInformationalSentinel(cleaned)) {
    return { value: cleaned, valid: true };
  }
  const lower = cleaned.toLowerCase().replace(/\s+/g, " ");
  if (VALID_APPLICATION_MODES.includes(lower)) {
    return { value: cleaned, valid: true };
  }
  if (
    /\b(online|offline|e-?sevai|csc|portal|both|hybrid)\b/i.test(lower) &&
    lower.length <= 80
  ) {
    return { value: cleaned, valid: true };
  }
  return {
    value: cleaned,
    valid: false,
    reason: `Invalid Application Mode '${cleaned}'. Expected Online, Offline, Both, e-Sevai, or "Not specified in official sources."`,
  };
}

function normalizeHeaderToken(header: string): string {
  return header
    .normalize("NFKC")
    .toLowerCase()
    .replace(/^q\d+[.\s:]*/i, "")
    .replace(/[\s_.\-/()&]+/g, "");
}

export interface ColumnMappingEntry {
  index: number;
  canonicalName: string;
  key: keyof Canonical26RowFields;
  required: boolean;
  matchedHeader: string | null;
  status: "mapped" | "missing_required" | "missing_optional";
}

export function analyzeColumnMapping(detectedHeaders: string[]): {
  columnMapping: ColumnMappingEntry[];
  unmappedHeaders: string[];
  headerLookup: Map<keyof Canonical26RowFields, string>;
} {
  const headerLookup = new Map<keyof Canonical26RowFields, string>();
  const usedHeaders = new Set<string>();

  const normalizedDetected = detectedHeaders.map((raw) => ({
    raw,
    exactNorm: raw.normalize("NFKC").trim().toLowerCase(),
    looseNorm: normalizeHeaderToken(raw),
  }));

  const columnMapping: ColumnMappingEntry[] = CANONICAL_26_COLUMNS.map((col) => {
    const colExact = col.header.normalize("NFKC").trim().toLowerCase();
    const aliasExacts = col.aliases.map((a) => a.normalize("NFKC").trim().toLowerCase());
    const aliasLooses = col.aliases.map(normalizeHeaderToken);

    let match =
      normalizedDetected.find((h) => !usedHeaders.has(h.raw) && h.exactNorm === colExact) ||
      normalizedDetected.find((h) => !usedHeaders.has(h.raw) && aliasExacts.includes(h.exactNorm)) ||
      normalizedDetected.find((h) => !usedHeaders.has(h.raw) && aliasLooses.includes(h.looseNorm));

    if (match) {
      usedHeaders.add(match.raw);
      headerLookup.set(col.key, match.raw);
    }

    return {
      index: col.index,
      canonicalName: col.header,
      key: col.key,
      required: col.required,
      matchedHeader: match ? match.raw : null,
      status: match
        ? "mapped"
        : col.required
        ? "missing_required"
        : "missing_optional",
    };
  });

  const unmappedHeaders = detectedHeaders.filter((h) => !usedHeaders.has(h));
  return { columnMapping, unmappedHeaders, headerLookup };
}

export function extractCanonical26Row(
  rawRow: Record<string, unknown>,
  headerLookup: Map<keyof Canonical26RowFields, string>
): Canonical26RowFields {
  const readVal = (key: keyof Canonical26RowFields): string => {
    const header = headerLookup.get(key);
    const val = header ? rawRow[header] : rawRow[key];
    if (val === null || val === undefined) return "";
    return sanitizeText(val);
  };

  return {
    timestamp: readVal("timestamp"),
    service_id: readVal("service_id"),
    service_type: readVal("service_type"),
    title_en: readVal("title_en"),
    title_ta: readVal("title_ta"),
    short_desc_en: readVal("short_desc_en"),
    short_desc_ta: readVal("short_desc_ta"),
    category: readVal("category"),
    department: readVal("department"),
    eligibility_en: readVal("eligibility_en"),
    eligibility_ta: readVal("eligibility_ta"),
    required_documents_en: readVal("required_documents_en"),
    required_documents_ta: readVal("required_documents_ta"),
    application_steps_en: readVal("application_steps_en"),
    application_steps_ta: readVal("application_steps_ta"),
    application_mode: readVal("application_mode"),
    official_url: readVal("official_url"),
    source_url: readVal("source_url"),
    fee: readVal("fee"),
    processing_time: readVal("processing_time"),
    helpline_number: readVal("helpline_number"),
    district_availability: readVal("district_availability"),
    benefits: readVal("benefits"),
    age_criteria: readVal("age_criteria"),
    income_criteria: readVal("income_criteria"),
    official_document_url: readVal("official_document_url"),
  };
}

export function serviceToCanonical26Row(s: GovernmentService): string[] {
  const eligEn = Array.isArray(s.eligibility_en) ? s.eligibility_en.join("\n") : "";
  const eligTa = Array.isArray(s.eligibility_ta) ? s.eligibility_ta.join("\n") : "";
  const docsEn = Array.isArray(s.required_documents)
    ? s.required_documents.map((d) => d.name_en).filter(Boolean).join("\n")
    : "";
  const docsTa = Array.isArray(s.required_documents)
    ? s.required_documents.map((d) => d.name_ta).filter(Boolean).join("\n")
    : "";
  const stepsEn = Array.isArray(s.steps)
    ? s.steps
        .map((st, idx) => `${st.step || idx + 1}. ${st.desc_en || st.title_en}`)
        .filter(Boolean)
        .join("\n")
    : "";
  const stepsTa = Array.isArray(s.steps)
    ? s.steps
        .map((st, idx) => `${st.step || idx + 1}. ${st.desc_ta || st.title_ta}`)
        .filter(Boolean)
        .join("\n")
    : "";

  return [
    s.source_timestamp || s.imported_at || s.last_verified_date || s.verification_date || "",
    s.service_id || s.id,
    s.service_type || (s.category_id === "schemes" ? "Welfare Scheme" : "Public Service"),
    s.title_en || "",
    s.title_ta || "",
    s.short_desc_en || "",
    s.short_desc_ta || "",
    s.category_en || s.category_id || "",
    s.department_en || "",
    eligEn,
    eligTa,
    docsEn,
    docsTa,
    stepsEn,
    stepsTa,
    s.application_mode || (s.steps?.some((st) => st.is_online) ? "Online" : ""),
    s.official_url || "",
    s.source_url || s.source_reference || "",
    s.fee_en || (typeof s.fee_amount === "number" ? String(s.fee_amount) : ""),
    s.processing_time_en || "",
    s.helpline_number || "",
    s.district_availability || "",
    s.benefits || "",
    s.age_criteria || "",
    s.income_criteria || "",
    s.official_document_url || "",
  ];
}
