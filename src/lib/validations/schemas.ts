import { z } from "zod";
import { sanitizeUrl, hasFormulaPrefix } from "@/lib/security/sanitize";
import {
  validateApplicationMode,
  validateOptionalOrSentinelUrl,
} from "@/lib/excel/schema-26";

const safeHttpUrl = (msg: string) =>
  z
    .string()
    .trim()
    .refine((val) => sanitizeUrl(val) !== null, { message: msg });

const safeText = (minLen: number, maxLen: number, msg: string) =>
  z
    .string()
    .trim()
    .min(minLen, msg)
    .max(maxLen, `Maximum ${maxLen} characters allowed`);

export const serviceStatusSchema = z.enum([
  "published",
  "pending_verification",
  "verified",
  "rejected",
  "draft",
  "archived",
]);

export const requiredDocumentItemSchema = z
  .object({
    id: z.string().trim().min(1).max(60),
    name_en: safeText(1, 200, "English document name is required"),
    name_ta: safeText(1, 240, "Tamil document name is required"),
    mandatory: z.boolean().default(true),
    description_en: z.string().trim().max(400).optional().default(""),
    description_ta: z.string().trim().max(500).optional().default(""),
  })
  .strict();

export const applicationStepItemSchema = z
  .object({
    step: z.coerce.number().int().min(1).max(50),
    title_en: safeText(1, 200, "Step English title is required"),
    title_ta: safeText(1, 240, "Step Tamil title is required"),
    desc_en: safeText(1, 1500, "Step English description is required"),
    desc_ta: safeText(1, 1800, "Step Tamil description is required"),
    is_online: z.boolean(),
    action_url: z
      .union([safeHttpUrl("Step action URL must be http/https"), z.literal("")])
      .optional(),
  })
  .strict();

const serviceCoreFields = {
  title_en: safeText(3, 200, "English title must be at least 3 characters"),
  title_ta: safeText(2, 240, "Tamil title is required"),
  department_en: safeText(3, 200, "Department in English is required"),
  department_ta: safeText(2, 240, "Department in Tamil is required"),
  category_id: safeText(1, 80, "Category is required"),
  short_desc_en: safeText(10, 600, "English summary must be at least 10 characters"),
  short_desc_ta: safeText(5, 800, "Tamil summary is required"),
  detailed_desc_en: safeText(20, 4000, "Detailed description is required"),
  detailed_desc_ta: safeText(10, 5000, "Tamil detailed description is required"),
  fee_amount: z.coerce.number().min(0, "Fee cannot be negative").max(1000000),
  fee_en: z.string().trim().max(200),
  fee_ta: z.string().trim().max(200),
  processing_time_en: safeText(2, 160, "Processing timeline is required"),
  processing_time_ta: safeText(2, 200, "Tamil processing timeline is required"),
  official_url: safeHttpUrl("Please enter a valid http/https official URL (e.g. https://www.tnesevai.tn.gov.in)"),
  source_reference: safeText(3, 300, "Source reference or Gazette Order is required"),
  eligibility_en: z.array(safeText(2, 500, "Eligibility criterion cannot be empty")).max(40).optional(),
  eligibility_ta: z.array(safeText(2, 600, "Tamil eligibility criterion cannot be empty")).max(40).optional(),
  required_documents: z.array(requiredDocumentItemSchema).max(30).optional(),
  steps: z.array(applicationStepItemSchema).max(30).optional(),
  portal_name_en: z.string().trim().max(200).optional(),
  portal_name_ta: z.string().trim().max(240).optional(),
  age_criteria: z.string().trim().max(200).optional(),
  income_criteria: z.string().trim().max(200).optional(),
  is_popular: z.boolean().optional(),
  icon_name: z.string().trim().max(50).optional(),
  verification_date: z.string().trim().max(40).optional(),
  last_verified_date: z.string().trim().max(40).optional(),
  verification_notes: z.string().trim().max(1000).optional(),
  status: serviceStatusSchema,
};

export const serviceFormSchema = z
  .object({
    ...serviceCoreFields,
    fee_en: z.string().trim().max(200).default("₹60"),
    fee_ta: z.string().trim().max(200).default("₹60"),
    status: serviceStatusSchema.default("pending_verification"),
  })
  .strict();

export const serviceUpdateSchema = z
  .object(serviceCoreFields)
  .partial()
  .strict();

export const publishStatusSchema = z
  .object({
    status: serviceStatusSchema,
  })
  .strict();

export const bulkImportPayloadSchema = z
  .object({
    services: z.array(z.record(z.string(), z.unknown())).min(1, "No services provided for import").max(600),
    batchId: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{3,80}$/, "Batch ID must contain only letters, numbers, '-' or '_' (3-80 chars)")
      .optional(),
    fileName: z.string().trim().min(1).max(200).optional(),
    initialStatus: z.enum(["draft", "pending_verification"]).default("pending_verification"),
  })
  .strict();

export const canonical26ImportRowSchema = z.object({
  timestamp: z.string().trim().max(80).optional().default(""),
  service_id: safeText(2, 80, "Q1. Service ID is required").refine(
    (v) => /^[a-zA-Z0-9._/-]{2,80}$/.test(v) && !hasFormulaPrefix(v),
    "Service ID must contain valid alphanumeric, '-', '_', or '.' characters"
  ),
  service_type: safeText(2, 120, "Q2. Service Type is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  title_en: safeText(2, 240, "Q3. Service Title (English) is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  title_ta: safeText(2, 280, "Q4. Service Title (Tamil) is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  short_desc_en: z.string().trim().max(2500).optional().default(""),
  short_desc_ta: z.string().trim().max(3000).optional().default(""),
  category: safeText(1, 120, "Q7. Category is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  department: safeText(2, 240, "Q8. Department Name is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  eligibility_en: z.string().trim().max(4000).optional().default(""),
  eligibility_ta: z.string().trim().max(4500).optional().default(""),
  required_documents_en: z.string().trim().max(4000).optional().default(""),
  required_documents_ta: z.string().trim().max(4500).optional().default(""),
  application_steps_en: z.string().trim().max(6000).optional().default(""),
  application_steps_ta: z.string().trim().max(7000).optional().default(""),
  application_mode: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default("")
    .refine((v) => validateApplicationMode(v).valid, {
      message: "Invalid Q15. Application Mode (use Online, Offline, Both, e-Sevai, or Not specified in official sources.)",
    }),
  official_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => validateOptionalOrSentinelUrl(v).valid, {
      message: "Invalid Q16. Official Application URL (must start with http:// or https://, or be empty/Not applicable.)",
    }),
  source_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => validateOptionalOrSentinelUrl(v).valid, {
      message: "Invalid Q17. Official Source URL (must start with http:// or https://, or be empty/Not specified in official sources.)",
    }),
  fee: z.union([z.number().min(0), z.string().max(160)]).optional().default(""),
  processing_time: z.string().trim().max(200).optional().default(""),
  helpline_number: z.string().trim().max(120).optional().default(""),
  district_availability: z.string().trim().max(300).optional().default(""),
  benefits: z.string().trim().max(2000).optional().default(""),
  age_criteria: z.string().trim().max(200).optional().default(""),
  income_criteria: z.string().trim().max(200).optional().default(""),
  official_document_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => validateOptionalOrSentinelUrl(v).valid, {
      message: "Invalid Q25. Official Government Document / GO / PDF URL (must start with http:// or https://, or be empty/Not available.)",
    }),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

export const bulkImportRowSchema = z.object({
  title_en: safeText(2, 200, "English service name is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  title_ta: safeText(2, 240, "Tamil service name is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  short_desc_en: safeText(5, 1000, "English description is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  short_desc_ta: safeText(5, 1200, "Tamil description is required").refine(
    (v) => !hasFormulaPrefix(v),
    "Spreadsheet formula prefix is not permitted"
  ),
  detailed_desc_en: z.string().max(4000).optional(),
  detailed_desc_ta: z.string().max(5000).optional(),
  category: safeText(1, 120, "Category is required"),
  department: safeText(2, 200, "Department is required"),
  eligibility: z.string().max(2000).optional(),
  required_documents: z.string().max(2000).optional(),
  application_steps: z.string().max(4000).optional(),
  fee: z.union([z.number().min(0), z.string().max(100)]).default(0),
  official_url: safeHttpUrl("Valid http/https official website URL required"),
  source_url: safeText(3, 500, "Official source URL or Gazette reference required").refine(
    (v) => !/^(?:java|vb)script:|data:/i.test(v),
    "Unsupported URI scheme in source reference"
  ),
  verification_date: z.string().max(40).optional(),
});

export type BulkImportRowValues = z.infer<typeof bulkImportRowSchema>;

export const verifyServiceActionSchema = z.object({
  verified_by: z.string().email("Admin email is required").optional(),
  verification_notes: z.string().trim().max(1000).optional(),
  confirm_accuracy: z.boolean().refine((val) => val === true, {
    message: "You must confirm that the information and official source are accurate.",
  }),
});

export const rejectServiceSchema = z.object({
  reason: safeText(5, 1000, "Please provide a clear rejection reason"),
});

export type VerifyServiceActionValues = z.infer<typeof verifyServiceActionSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid administrator email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
  challengeToken: z.string().min(10, "Security challenge missing. Please refresh.").max(1000),
  challengeAnswer: z.string().trim().min(4, "Please enter the 6-character verification code").max(12),
  totpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a valid 6-digit authenticator code")
    .optional()
    .or(z.literal("")),
});

export type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export const feedbackSchema = z.object({
  citizen_name: safeText(1, 120, "Please enter your name"),
  contact: safeText(1, 120, "Please enter your email or phone number"),
  service_topic: safeText(1, 160, "Topic is required"),
  feedback_text: safeText(1, 2000, "Please enter your feedback"),
  rating: z.coerce.number().int().min(1).max(5),
});

export type FeedbackFormValues = z.infer<typeof feedbackSchema>;

const schemeCoreFields = {
  title_en: safeText(3, 200, "English title is required"),
  title_ta: safeText(2, 240, "Tamil title is required"),
  department_en: safeText(2, 200, "English department is required"),
  department_ta: safeText(2, 240, "Tamil department is required").optional(),
  benefit_en: safeText(3, 500, "English benefit summary is required"),
  benefit_ta: safeText(3, 600, "Tamil benefit summary is required").optional(),
  target_audience_en: z.string().trim().max(300).optional(),
  target_audience_ta: z.string().trim().max(400).optional(),
  short_desc_en: safeText(5, 800, "English summary is required").optional(),
  short_desc_ta: safeText(5, 1000, "Tamil summary is required").optional(),
  eligibility_en: z.array(safeText(2, 500, "Eligibility criterion cannot be empty")).max(30).optional(),
  eligibility_ta: z.array(safeText(2, 600, "Tamil eligibility criterion cannot be empty")).max(30).optional(),
  required_documents: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
  official_url: safeHttpUrl("Valid http/https portal URL is required"),
  source_reference: safeText(2, 300, "Source reference is required").optional(),
  verification_date: z.string().trim().max(40).optional(),
  last_verified_date: z.string().trim().max(40).optional(),
  status: z.enum(["published", "verified", "pending_verification", "draft", "archived", "rejected"]),
};

export const schemeFormSchema = z
  .object({
    ...schemeCoreFields,
    status: z.enum(["published", "verified", "pending_verification", "draft", "archived", "rejected"]).default("pending_verification"),
  })
  .strict();

export const schemeUpdateSchema = z.object(schemeCoreFields).partial().strict();

const categoryCoreFields = {
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Invalid category slug").max(80).optional(),
  name_en: safeText(2, 120, "English category name is required"),
  name_ta: safeText(2, 160, "Tamil category name is required"),
  description_en: safeText(5, 400, "English description is required"),
  description_ta: safeText(5, 500, "Tamil description is required").optional(),
  icon_name: z.string().trim().max(40),
  bg_color: z.string().trim().max(120).optional(),
  badge_color: z.string().trim().max(120).optional(),
};

export const categoryFormSchema = z
  .object({
    ...categoryCoreFields,
    icon_name: z.string().trim().max(40).default("Layers"),
  })
  .strict();

export const categoryUpdateSchema = z.object(categoryCoreFields).partial().strict();

const departmentCoreFields = {
  name_en: safeText(3, 200, "English department name is required"),
  name_ta: safeText(2, 240, "Tamil department name is required"),
  code: z.string().trim().max(40).optional(),
  website_url: z.union([safeHttpUrl("Valid http/https website URL required"), z.literal("")]).optional(),
};

export const departmentFormSchema = z.object(departmentCoreFields).strict();
export const departmentUpdateSchema = z.object(departmentCoreFields).partial().strict();

const documentCoreFields = {
  name_en: safeText(2, 160, "Document name is required"),
  name_ta: safeText(2, 200, "Tamil document name is required"),
  type: safeText(2, 100, "Document type is required"),
  formats: safeText(2, 100, "Allowed formats required"),
  max_size_kb: z.coerce.number().int().min(10).max(51200).optional(),
};

export const documentFormSchema = z.object(documentCoreFields).strict();
export const documentUpdateSchema = z.object(documentCoreFields).partial().strict();

const knowledgeCoreFields = {
  query_pattern: safeText(4, 300, "Query pattern is required"),
  answer_ta: safeText(5, 3000, "Tamil answer is required"),
  answer_en: safeText(5, 3000, "English answer is required"),
  language: z.enum(["Tamil", "English", "Bilingual"]),
  related_service: safeText(2, 200, "Related service is required"),
  source_reference: safeText(2, 300, "Source reference is required"),
  official_url: safeHttpUrl("Valid http/https official URL required"),
  verification_status: z.enum(["published", "pending_verification", "archived"]),
};

export const knowledgeFormSchema = z
  .object({
    ...knowledgeCoreFields,
    language: z.enum(["Tamil", "English", "Bilingual"]).default("Bilingual"),
    verification_status: z.enum(["published", "pending_verification", "archived"]).default("pending_verification"),
  })
  .strict();

export const knowledgeUpdateSchema = z.object(knowledgeCoreFields).partial().strict();

const sourceCoreFields = {
  name: safeText(3, 200, "Source portal name is required"),
  department: safeText(3, 200, "Department name is required"),
  official_url: safeHttpUrl("Valid http/https portal URL required"),
  status: z.enum(["active", "needs_review", "broken"]),
};

export const sourceFormSchema = z
  .object({
    ...sourceCoreFields,
    status: z.enum(["active", "needs_review", "broken"]).default("active"),
  })
  .strict();

export const sourceUpdateSchema = z.object(sourceCoreFields).partial().strict();

export const feedbackStatusSchema = z
  .object({
    status: z.enum(["reviewed", "pending"]),
  })
  .strict();

export const settingsFormSchema = z.object({
  platform_name: safeText(3, 200, "Platform name is required").optional(),
  tagline_en: safeText(3, 200, "Tagline is required").optional(),
  tagline_ta: safeText(3, 200, "Tamil tagline is required").optional(),
  verification_authority: safeText(3, 200, "Verification authority label is required").optional(),
  default_helpline: z.string().trim().max(40).optional(),
  maintenance_mode: z.boolean().optional(),
  ai_temperature: z.coerce.number().min(0).max(1).optional(),
  ai_grounding_threshold: z.coerce.number().min(0).max(1).optional(),
  max_upload_size_mb: z.coerce.number().int().min(1).max(20).optional(),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, "Query is required").max(1000, "Query exceeds 1000 character limit"),
  language: z.enum(["en", "ta"]).optional(),
  serviceSlug: z.string().trim().regex(/^[a-z0-9-]+$/).max(120).optional(),
  conversationId: z.string().trim().max(100).optional(),
});

export const aiFeedbackSchema = z.object({
  messageId: z.string().trim().min(1).max(120),
  conversationId: z.string().trim().max(120).optional(),
  type: z.enum(["liked", "disliked"]),
  comment: z.string().trim().max(1000).optional(),
});
