/**
 * MAKKAL AI - Backend Automated Verification Runner
 * Runs under Node 26 without native binary dependencies
 */

import assert from "node:assert";

// Path resolution setup
import path from "node:path";
import { fileURLToPath } from "node:url";

console.log("\n=======================================================");
console.log("  MAKKAL AI – Backend Architecture Automated Test Suite ");
console.log("=======================================================\n");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    process.stdout.write(`  ▶ RUNS: ${name} ... `);
    await fn();
    console.log(`\x1b[32m✔ PASS\x1b[0m`);
    passed++;
  } catch (err) {
    console.log(`\x1b[31m✖ FAIL\x1b[0m`);
    console.error("    Error:", err.message);
    if (err.stack) console.error("    Stack:", err.stack.split("\n")[1]);
    failed++;
  }
}

// 1. Zod Validation Tests
import {
  serviceFormSchema,
  adminLoginSchema,
  feedbackSchema,
  bulkImportRowSchema,
  verifyServiceActionSchema,
} from "../src/lib/validations/schemas.ts";
import { buildXlsxBuffer, readSpreadsheetRows } from "../src/lib/excel/import-utils.ts";

await test("Validation: serviceFormSchema accepts valid Government Service", () => {
  const validService = {
    title_en: "Income Certificate",
    title_ta: "வருமானச் சான்றிதழ்",
    department_en: "Revenue and Disaster Management Department",
    department_ta: "வருவாய் மற்றும் பேரிடர் மேலாண்மைத் துறை",
    category_id: "services",
    short_desc_en: "Official certificate verifying annual household income across Tamil Nadu.",
    short_desc_ta: "குடும்பத்தின் ஆண்டு வருமானத்தை உறுதிப்படுத்தும் சான்றிதழ்.",
    detailed_desc_en: "Issued by the Tahsildar / Revenue Department. Valid for scholarship and welfare schemes.",
    detailed_desc_ta: "வட்டாட்சியர் அலுவலகம் மூலம் 15 நாட்களில் வழங்கப்படுகிறது.",
    fee_amount: 60,
    fee_en: "₹60",
    fee_ta: "₹60",
    processing_time_en: "15 Days",
    processing_time_ta: "15 நாட்கள்",
    official_url: "https://www.tnesevai.tn.gov.in",
    source_reference: "Revenue Department G.O. Ms 132",
    status: "published",
  };
  const res = serviceFormSchema.safeParse(validService);
  assert.strictEqual(res.success, true);
});

await test("Validation: serviceFormSchema rejects invalid official URLs", () => {
  const invalidService = {
    title_en: "Income Certificate",
    title_ta: "வருமானச் சான்றிதழ்",
    official_url: "invalid-not-a-url",
  };
  const res = serviceFormSchema.safeParse(invalidService);
  assert.strictEqual(res.success, false);
});

await test("Validation: feedbackSchema enforces ratings 1 to 5 and contact details", () => {
  const validFeedback = {
    citizen_name: "Meenakshi Sundaram",
    contact: "9876543210",
    service_topic: "Income Certificate",
    feedback_text: "Very clear instructions on required documents.",
    rating: 5,
  };
  const res = feedbackSchema.safeParse(validFeedback);
  assert.strictEqual(res.success, true);

  const invalidFeedback = { ...validFeedback, rating: 6 };
  const resInvalid = feedbackSchema.safeParse(invalidFeedback);
  assert.strictEqual(resInvalid.success, false);
});

// 2. Repositories Tests
import { ServiceRepository } from "../src/lib/repositories/serviceRepository.ts";
import { SchemeRepository } from "../src/lib/repositories/schemeRepository.ts";
import { CategoryRepository } from "../src/lib/repositories/categoryRepository.ts";
import { SourceRepository } from "../src/lib/repositories/sourceRepository.ts";
import { FeedbackRepository } from "../src/lib/repositories/feedbackRepository.ts";
import { AuditRepository } from "../src/lib/repositories/auditRepository.ts";
import { DepartmentRepository } from "../src/lib/repositories/departmentRepository.ts";
import { DocumentRepository } from "../src/lib/repositories/documentRepository.ts";
import { SettingsRepository } from "../src/lib/repositories/settingsRepository.ts";

await test("Repository: ServiceRepository lists published services with pagination", async () => {
  const res = await ServiceRepository.list({ page: 1, pageSize: 6, onlyPublished: true });
  assert.ok(res.services.length > 0);
  assert.ok(res.total >= res.services.length);
  assert.strictEqual(res.page, 1);
  assert.strictEqual(res.pageSize, 6);
  assert.ok(res.totalPages >= 1);
});

await test("Repository: ServiceRepository finds by slug (income-certificate)", async () => {
  const service = await ServiceRepository.getBySlug("income-certificate");
  assert.ok(service !== null);
  assert.strictEqual(service?.slug, "income-certificate");
  assert.strictEqual(service?.fee_amount, 60);
  assert.ok(service?.official_url.includes("tn.gov.in"));
});

await test("Repository: ServiceRepository supports bilingual search", async () => {
  const enRes = await ServiceRepository.list({ search: "Income" });
  assert.ok(enRes.services.some((s) => s.slug === "income-certificate"));

  const taRes = await ServiceRepository.list({ search: "வருமான" });
  assert.ok(taRes.services.some((s) => s.slug === "income-certificate"));
});

await test("Repository: SchemeRepository lists welfare schemes and retrieves KMUT", async () => {
  const schemes = await SchemeRepository.list();
  assert.ok(schemes.length > 0);
  const kmut = await SchemeRepository.getBySlug("kalaignar-magalir-urimai-thittam");
  assert.ok(kmut !== null);
  assert.ok(kmut?.benefit_en.includes("1,000"));
});

await test("Repository: CategoryRepository and SourceRepository return verified records", async () => {
  const categories = await CategoryRepository.list();
  assert.ok(categories.length > 0);

  const sources = await SourceRepository.list();
  assert.ok(sources.length > 0);
  assert.ok(sources.some((s) => s.official_url.includes("tnesevai.tn.gov.in")));
});

await test("Repository: DepartmentRepository and DocumentRepository list master data", async () => {
  const depts = await DepartmentRepository.list();
  assert.ok(depts.length >= 6);

  const docs = await DocumentRepository.list();
  assert.ok(docs.length >= 6);
  assert.ok(docs.some((d) => d.name_en === "Aadhaar Card"));
});

await test("Repository: SettingsRepository returns civic platform defaults", async () => {
  const settings = await SettingsRepository.get();
  assert.strictEqual(settings.default_helpline, "1100");
  assert.ok(settings.platform_name.includes("MAKKAL AI"));
});

// 3. Admin Verification Workflow & Audit Trails
await test("Admin Workflow: Service creation, publication toggle & audit logging", async () => {
  const created = await ServiceRepository.create(
    {
      slug: "test-verif-" + Date.now(),
      title_en: "Integration Verification Service",
      title_ta: "சரிபார்ப்பு சேவை",
      department_en: "Revenue and Disaster Management Department",
      department_ta: "வருவாய்த் துறை",
      category_id: "services",
      category_en: "Certificates",
      category_ta: "சான்றிதழ்கள்",
      short_desc_en: "Test service for verifying audit pipeline.",
      short_desc_ta: "ஆடிட் பைப்லைன் சோதனைக்கான சேவை.",
      detailed_desc_en: "Full details for test verification.",
      detailed_desc_ta: "முழு விவரங்கள்.",
      fee_amount: 0,
      fee_en: "FREE",
      fee_ta: "இலவசம்",
      processing_time_en: "1 Day",
      processing_time_ta: "1 நாள்",
      official_url: "https://www.tn.gov.in",
      source_reference: "Admin Test Order",
      status: "pending_verification",
      is_popular: false,
      icon_name: "FileCheck",
      eligibility_en: ["Tamil Nadu Citizen"],
      eligibility_ta: ["தமிழ்நாடு குடிமகன்"],
      documents: [{ name_en: "Aadhaar", name_ta: "ஆதார்", mandatory: true }],
      steps: [{ step_number: 1, title_en: "Apply", title_ta: "விண்ணப்பிக்க", desc_en: "Online", desc_ta: "ஆன்லைன்" }],
      last_verified_date: "2025-04-16",
    },
    "audit-tester@makkal.tn.gov.in"
  );

  assert.ok(created.id);
  assert.strictEqual(created.status, "pending_verification");

  // Toggle to published
  const published = await ServiceRepository.setPublishStatus(
    created.id,
    "published",
    "approver@makkal.tn.gov.in"
  );
  assert.strictEqual(published?.status, "published");

  // Verify Audit Log entry exists
  const logs = await AuditRepository.list(10);
  assert.ok(logs.length > 0);
  assert.ok(logs.some((l) => l.documentId === created.id));
});

await test("Citizen Feedback: Create and update review status", async () => {
  const fb = await FeedbackRepository.create({
    citizen_name: "Anand R",
    contact: "anand@example.com",
    service_topic: "Aadhaar Services",
    feedback_text: "Clear and helpful guidance on mandatory biometric updates.",
    rating: 5,
  });

  assert.ok(fb.id);
  assert.strictEqual(fb.status, "pending");

  const reviewed = await FeedbackRepository.updateStatus(fb.id, "reviewed");
  assert.strictEqual(reviewed?.status, "reviewed");
});

// 4. Gemini AI RAG & Grounded Retrieval
import { detectLanguage, generateRAGChatResponse } from "../src/lib/ai/gemini.ts";
import { AIRepository } from "../src/lib/repositories/aiRepository.ts";

await test("AI RAG: Language detection (Tamil & English)", () => {
  assert.strictEqual(detectLanguage("வருமானச் சான்றிதழ் பெறுவது எப்படி?"), "ta");
  assert.strictEqual(detectLanguage("How do I apply for an Income Certificate?"), "en");
  assert.strictEqual(detectLanguage("வணக்கம்"), "ta");
  assert.strictEqual(detectLanguage("Hello MAKKAL AI"), "en");
});

await test("AI RAG: Grounded response for Income Certificate in Tamil", async () => {
  const res = await generateRAGChatResponse("வருமானச் சான்றிதழ் எப்படி பெறுவது?", "ta");
  assert.strictEqual(res.role, "assistant");
  assert.ok(res.content.length > 20);
  assert.ok(res.source_citations.length > 0);
  assert.ok(res.source_citations[0].url.includes("tn.gov.in"));
});

await test("AI RAG: Grounded response for Kalaignar Magalir Urimai Thittam in English", async () => {
  const res = await generateRAGChatResponse("Who is eligible for Kalaignar Magalir Urimai Thittam?", "en");
  assert.strictEqual(res.role, "assistant");
  assert.ok(res.content.toLowerCase().includes("women") || res.content.toLowerCase().includes("income"));
  assert.ok(res.suggested_actions && res.suggested_actions.length > 0);
});

await test("AI RAG: Grounded response for Patta Transfer from Admin-verified catalog", async () => {
  const res = await generateRAGChatResponse(
    "How to apply for Patta / Chitta Name Transfer & Extract?",
    "en",
    "patta-chitta-transfer"
  );
  assert.strictEqual(res.role, "assistant");
  assert.ok(res.content.toLowerCase().includes("patta"));
  assert.ok(res.source_citations && res.source_citations.length > 0);
  assert.ok(res.suggested_actions?.some((a) => a.slug === "patta-chitta-transfer"));
});

await test("AI RAG: Zero-retention privacy enforces no chat storage", async () => {
  const convId = "conv-test-" + Date.now();
  await AIRepository.saveMessage(
    convId,
    {
      id: "usr-msg-1",
      role: "user",
      content: "Hello AI",
      timestamp: "Just now",
    },
    "en"
  );

  const history = await AIRepository.getHistory(convId);
  assert.strictEqual(history.length, 0);

  await AIRepository.saveFeedback({
    messageId: "usr-msg-1",
    conversationId: convId,
    type: "liked",
    comment: "Accurate guidance",
  });
});

// 5. Excel Bulk Import & Verification Workflow Tests
await test("Validation: bulkImportRowSchema accepts valid row and rejects invalid URLs", () => {
  const validRow = {
    title_en: "Legal Heir Certificate",
    title_ta: "வாரிசுச் சான்றிதழ்",
    short_desc_en: "Certificate establishing legal heirs of a deceased person.",
    short_desc_ta: "இறந்த நபரின் சட்டப்பூர்வ வாரிசுகளை உறுதிப்படுத்தும் சான்றிதழ்.",
    category: "Certificates",
    department: "Revenue and Disaster Management Department",
    official_url: "https://tnesevai.tn.gov.in",
    source_url: "https://cms.tn.gov.in/go_order.pdf",
    fee: 60,
  };
  const resValid = bulkImportRowSchema.safeParse(validRow);
  assert.strictEqual(resValid.success, true);

  const invalidRow = { ...validRow, official_url: "not-a-valid-url" };
  const resInvalid = bulkImportRowSchema.safeParse(invalidRow);
  assert.strictEqual(resInvalid.success, false);
});

await test("Validation: verifyServiceActionSchema enforces accuracy confirmation", () => {
  const validAction = {
    verified_by: "officer@makkal.tn.gov.in",
    verification_notes: "Verified against G.O. Ms 34",
    confirm_accuracy: true,
  };
  const resValid = verifyServiceActionSchema.safeParse(validAction);
  assert.strictEqual(resValid.success, true);

  const invalidAction = { ...validAction, confirm_accuracy: false };
  const resInvalid = verifyServiceActionSchema.safeParse(invalidAction);
  assert.strictEqual(resInvalid.success, false);
});

await test("Excel Engine: Generates and parses spreadsheet with 13 standard columns", async () => {
  const headers = [
    "Service Name (English)",
    "Service Name (Tamil)",
    "Description (English)",
    "Description (Tamil)",
    "Category",
    "Department",
    "Eligibility",
    "Required Documents",
    "Application Steps",
    "Application Fee",
    "Official Website URL",
    "Official Source URL",
    "Last Verified Date",
  ];
  const sampleRow = [
    "Patta Chitta Transfer",
    "பட்டா சிட்டா பெயர் மாற்றம்",
    "Land title mutation and ownership record certificate.",
    "நில உரிமை மற்றும் பட்டா பெயர் மாற்ற சான்றிதழ்.",
    "Land Administration",
    "Revenue Department",
    "Land owner in Tamil Nadu",
    "Registered Sale Deed; Previous Patta; Encumbrance Certificate",
    "1. Apply on Tamil Nilam portal; 2. VAO field inspection; 3. Tahsildar approval",
    60,
    "https://eservices.tn.gov.in/eservicesnew/index.html",
    "https://tnrevenue.tn.gov.in",
    "2026-04-15",
  ];

  const buffer = await buildXlsxBuffer([headers, sampleRow]);
  assert.ok(buffer.length > 0);

  // Read back and verify columns safely via read-excel-file + macro check
  const parsedResult = await readSpreadsheetRows(buffer, ".xlsx");
  assert.strictEqual(parsedResult.hasMacros, false);
  const parsed = parsedResult.rows;
  assert.strictEqual(parsed.length, 1);
  assert.strictEqual(parsed[0]["Service Name (English)"], "Patta Chitta Transfer");
  assert.strictEqual(parsed[0]["Application Fee"], 60);
});

await test("Duplicate Detection: ServiceRepository.findExistingDuplicates identifies existing titles", async () => {
  const duplicates = await ServiceRepository.findExistingDuplicates([
    "Income Certificate",
    "income certificate",
    "Completely Brand New Service Never Seen Before",
  ]);

  assert.strictEqual(duplicates.duplicateTitles.length, 2);
  assert.ok(duplicates.duplicateTitles.includes("Income Certificate"));
});

let testImportedId = "";
await test("Bulk Import: ServiceRepository.importBatch sets PENDING_VERIFICATION status", async () => {
  const batchId = "batch-test-" + Date.now();
  const toImport = [
    {
      slug: "first-graduate-scholarship-" + Date.now(),
      title_en: "First Graduate Concession Scheme",
      title_ta: "முதல் பட்டதாரி சலுகைத் திட்டம்",
      department_en: "Higher Education Department",
      department_ta: "உயர் கல்வித் துறை",
      category_id: "education",
      category_en: "Education",
      category_ta: "கல்வி",
      short_desc_en: "Tuition fee waiver for first generation graduate students.",
      short_desc_ta: "முதல் தலைமுறை பட்டதாரி மாணவர்களுக்கான கல்விக் கட்டணச் சலுகை.",
      detailed_desc_en: "Detailed criteria and guidelines for undergraduate admission fee exemption.",
      detailed_desc_ta: "விரிவான வழிகாட்டுதல்கள்.",
      eligibility_en: ["No degree holder in direct family", "Tamil Nadu native"],
      eligibility_ta: ["குடும்பத்தில் முதல் பட்டதாரி"],
      required_documents: [
        {
          id: "d1",
          name_en: "12th Marksheet",
          name_ta: "12-ஆம் வகுப்பு மதிப்பெண் சான்றிதழ்",
          mandatory: true,
          description_en: "Proof of clearing qualifying exam",
          description_ta: "சான்று",
        },
      ],
      steps: [
        {
          step: 1,
          title_en: "Submit Application",
          title_ta: "விண்ணப்பிக்கவும்",
          desc_en: "Online submission via e-Sevai",
          desc_ta: "ஆன்லைன் விண்ணப்பம்",
          is_online: true,
        },
      ],
      fee_amount: 0,
      fee_en: "FREE",
      fee_ta: "இலவசம்",
      processing_time_en: "10 Days",
      processing_time_ta: "10 நாட்கள்",
      official_url: "https://tnesevai.tn.gov.in",
      portal_name_en: "TNeGA Portal",
      portal_name_ta: "தமிழ்நாடு மின்னாளுமை",
      verification_date: "2026-04-15",
      verified_by: "Pending Verification",
      source_reference: "Higher Education Dept G.O. 85",
      source_url: "https://tndce.tn.gov.in/orders/go_85.pdf",
      status: "pending_verification",
      is_popular: false,
      icon_name: "GraduationCap",
    },
  ];

  const result = await ServiceRepository.importBatch(
    toImport,
    "import-officer@makkal.tn.gov.in",
    batchId
  );

  assert.strictEqual(result.importedCount, 1);
  assert.strictEqual(result.services[0].status, "pending_verification");
  assert.strictEqual(result.services[0].batch_id, batchId);
  testImportedId = result.services[0].id;
});

await test("Catalog Segregation: Public catalog excludes PENDING_VERIFICATION services", async () => {
  const publicList = await ServiceRepository.list({ onlyPublished: true, pageSize: 200 });
  const existsInPublic = publicList.services.some((s) => s.id === testImportedId);
  assert.strictEqual(existsInPublic, false, "Pending verification service must NOT appear in public catalog");
});

await test("Verification Workflow: ServiceRepository.verifyAndPublish transitions to PUBLISHED and updates audit trail", async () => {
  assert.ok(testImportedId, "Imported ID must exist from previous test");
  const verified = await ServiceRepository.verifyAndPublish(
    testImportedId,
    "senior-verifier@makkal.tn.gov.in",
    "Verified against Higher Education Dept G.O. 85"
  );

  assert.ok(verified !== null);
  assert.strictEqual(verified?.status, "published");
  assert.strictEqual(verified?.verified_by, "senior-verifier@makkal.tn.gov.in");
  assert.ok(verified?.verified_at);

  // Now verify it appears in public catalog
  const publicList = await ServiceRepository.list({ onlyPublished: true, pageSize: 200 });
  const existsInPublic = publicList.services.some((s) => s.id === testImportedId);
  assert.strictEqual(existsInPublic, true, "Verified service MUST appear in public catalog");
});

await test("Workflow Segregation: ServiceRepository.verifyRecord separates VERIFIED stage from PUBLISHED", async () => {
  const created = await ServiceRepository.create(
    {
      slug: "verify-stage-test-" + Date.now(),
      title_en: "Two Stage Verification Service",
      title_ta: "இரு நிலை சரிபார்ப்பு சேவை",
      department_en: "Revenue Department",
      department_ta: "வருவாய்த் துறை",
      category_id: "services",
      category_en: "Certificates",
      category_ta: "சான்றிதழ்கள்",
      short_desc_en: "Testing separate verify vs publish separation of duties.",
      short_desc_ta: "சோதனை சேவை",
      detailed_desc_en: "Detailed description for two-stage governance verification.",
      detailed_desc_ta: "விரிவான சோதனை",
      fee_amount: 0,
      fee_en: "FREE",
      fee_ta: "இலவசம்",
      processing_time_en: "7 Days",
      processing_time_ta: "7 நாட்கள்",
      official_url: "https://www.tn.gov.in",
      portal_name_en: "TN Portal",
      portal_name_ta: "தமிழ்நாடு தளம்",
      verification_date: "2026-04-16",
      verified_by: "Pending",
      source_reference: "Revenue G.O. 99",
      status: "pending_verification",
      is_popular: false,
      icon_name: "FileCheck",
      eligibility_en: [],
      eligibility_ta: [],
      required_documents: [],
      steps: [],
    },
    "editor@makkal.tn.gov.in"
  );

  const verifiedOnly = await ServiceRepository.verifyRecord(
    created.id,
    "verifier@makkal.tn.gov.in",
    "Checked gazette citation"
  );
  assert.strictEqual(verifiedOnly?.status, "verified");

  const publicBeforePublish = await ServiceRepository.list({ onlyPublished: true, pageSize: 200 });
  assert.strictEqual(
    publicBeforePublish.services.some((s) => s.id === created.id),
    false,
    "VERIFIED (un-published) service must NOT leak to public catalog"
  );
});

await test("Rejection Workflow: ServiceRepository.rejectService marks status as REJECTED", async () => {
  const toReject = await ServiceRepository.create(
    {
      slug: "invalid-proposal-" + Date.now(),
      title_en: "Unverifiable Service Proposal",
      title_ta: "சரிபார்க்க முடியாத சேவை",
      department_en: "Unknown Department",
      department_ta: "துறை",
      category_id: "other",
      category_en: "Other",
      category_ta: "பிற",
      short_desc_en: "Unverified service test",
      short_desc_ta: "சோதனை",
      detailed_desc_en: "Detailed test",
      detailed_desc_ta: "விவரம்",
      fee_amount: 0,
      fee_en: "FREE",
      fee_ta: "இலவசம்",
      processing_time_en: "N/A",
      processing_time_ta: "N/A",
      official_url: "https://tn.gov.in",
      portal_name_en: "Portal",
      portal_name_ta: "போர்டல்",
      verification_date: "2026-04-15",
      verified_by: "Pending",
      source_reference: "Unknown source",
      status: "pending_verification",
      is_popular: false,
      icon_name: "HelpCircle",
      eligibility_en: [],
      eligibility_ta: [],
      required_documents: [],
      steps: [],
    },
    "officer@makkal.tn.gov.in"
  );

  const rejected = await ServiceRepository.rejectService(
    toReject.id,
    "senior-verifier@makkal.tn.gov.in",
    "Missing mandatory gazette order reference."
  );

  assert.strictEqual(rejected?.status, "rejected");
  assert.ok(rejected?.verification_notes?.includes("Missing mandatory"));
});

await test("Validation Hardening: Update schemas preserve omitted defaults & reject batchId/action_url abuse", async () => {
  const {
    serviceUpdateSchema,
    schemeUpdateSchema,
    bulkImportPayloadSchema,
  } = await import("../src/lib/validations/schemas.ts");

  const partialService = serviceUpdateSchema.safeParse({ title_en: "Updated Service Name" });
  assert.strictEqual(partialService.success, true);
  assert.strictEqual("status" in partialService.data, false, "serviceUpdateSchema must NOT inject default status");
  assert.strictEqual("fee_en" in partialService.data, false, "serviceUpdateSchema must NOT inject default fee_en");
  assert.strictEqual("is_popular" in partialService.data, false, "serviceUpdateSchema must NOT inject default is_popular");

  const partialScheme = schemeUpdateSchema.safeParse({ benefit_en: "Monthly assistance of ₹1,500" });
  assert.strictEqual(partialScheme.success, true);
  assert.strictEqual("status" in partialScheme.data, false, "schemeUpdateSchema must NOT inject default status");

  const traversalImport = bulkImportPayloadSchema.safeParse({
    services: [{ title_en: "Test" }],
    batchId: "../images/malicious",
  });
  assert.strictEqual(traversalImport.success, false, "Path traversal batchId must be rejected");

  const validImport = bulkImportPayloadSchema.safeParse({
    services: [{ title_en: "Test" }],
    batchId: "batch_2026-12",
  });
  assert.strictEqual(validImport.success, true);

  const xssStep = serviceFormSchema.safeParse({
    title_en: "Income Certificate",
    title_ta: "வருமானச் சான்றிதழ்",
    department_en: "Revenue Department",
    department_ta: "வருவாய்த் துறை",
    category_id: "services",
    short_desc_en: "Official income verification certificate in Tamil Nadu.",
    short_desc_ta: "வருமானச் சான்றிதழ் விளக்கம்.",
    detailed_desc_en: "Issued by the Tahsildar via e-Sevai after field verification.",
    detailed_desc_ta: "வட்டாட்சியர் மூலம் வழங்கப்படும் சான்றிதழ்.",
    fee_amount: 60,
    fee_en: "₹60",
    fee_ta: "₹60",
    processing_time_en: "15 Days",
    processing_time_ta: "15 நாட்கள்",
    official_url: "https://www.tnesevai.tn.gov.in",
    source_reference: "Revenue G.O. 132",
    steps: [
      {
        step: 1,
        title_en: "Portal Login",
        title_ta: "உள்நுழையவும்",
        desc_en: "Open official portal",
        desc_ta: "போர்ட்டலைத் திறக்கவும்",
        is_online: true,
        action_url: "javascript:alert(1)",
      },
    ],
  });
  assert.strictEqual(xssStep.success, false, "steps[].action_url must reject javascript: URI");
});

await test("Security: Zip Bomb EOCD pre-check rejects forged >50MB uncompressed OOXML before parsing", async () => {
  const { zipSync } = await import("fflate");
  const crafted = Buffer.from(
    zipSync({
      "xl/workbook.xml": Buffer.from("<workbook/>", "utf8"),
    })
  );
  // Locate Central Directory header signature PK\x01\x02 and patch uncompressedSize (offset +24) to 250 MB
  const cdSig = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  const cdPos = crafted.indexOf(cdSig);
  assert.ok(cdPos !== -1, "Central Directory header must exist in test ZIP");
  crafted.writeUInt32LE(250 * 1024 * 1024, cdPos + 24);

  await assert.rejects(
    async () => readSpreadsheetRows(crafted, ".xlsx"),
    /(decompressed size|limit|uncompressed)/i,
    "Inflated uncompressed ZIP size must be rejected pre-decompression"
  );
});

await test("Security: SSRF guard blocks loopback, cloud metadata & private IPv4/IPv6 targets", async () => {
  const {
    resolveAndValidatePublicUrl,
    isPrivateIpAddress,
    safeOutboundProbe,
  } = await import("../src/lib/security/ssrf.ts");
  for (const blocked of [
    "http://127.0.0.1:8080/admin",
    "http://169.254.169.254/latest/meta-data/",
    "http://10.0.0.5/internal",
    "http://[::1]:3000/",
    "http://[::ffff:7f00:1]/",
    "http://0177.0.0.1/",
    "http://0x7f000001/",
    "http://198.51.100.2/",
    "http://localhost/secret",
    "javascript:alert(1)",
    "file:///etc/passwd",
  ]) {
    const res = await resolveAndValidatePublicUrl(blocked);
    assert.strictEqual(res.ok, false, `Expected SSRF guard to block ${blocked}`);
    const probe = await safeOutboundProbe(blocked);
    assert.strictEqual(probe.ok, false);
    assert.ok(probe.blockedReason, `Expected blockedReason for ${blocked}`);
  }

  for (const privIp of [
    "127.0.0.1",
    "10.0.0.1",
    "169.254.169.254",
    "192.0.2.1",
    "198.18.0.1",
    "203.0.113.5",
    "224.0.0.1",
    "100.64.0.1",
    "::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "64:ff9b::1",
    "2001::1",
    "2002:7f00:0001::1",
    "fc00::1",
    "fe80::1",
    "fec0::1",
    "ff02::1",
  ]) {
    assert.strictEqual(isPrivateIpAddress(privIp), true, `Expected IP ${privIp} to be classified private/reserved`);
  }
  assert.strictEqual(isPrivateIpAddress("1.1.1.1"), false);
  assert.strictEqual(isPrivateIpAddress("2606:4700:4700::1111"), false);
});

await test("Security: Streaming OOXML unzipper blocks lied-header Zip Bomb (>10MB actual stream even when CD claims 16B)", async () => {
  const { zipSync } = await import("fflate");
  const crafted = Buffer.from(
    zipSync({
      "xl/huge_bomb.xml": Buffer.alloc(11 * 1024 * 1024, 65),
    })
  );
  // Forged header claiming uncompressedSize = 16 bytes to bypass naive metadata-only checks
  const cdSig = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  const cdPos = crafted.indexOf(cdSig);
  assert.ok(cdPos !== -1);
  crafted.writeUInt32LE(16, cdPos + 24);

  await assert.rejects(
    async () => readSpreadsheetRows(crafted, ".xlsx"),
    /actual decompressed stream exceeds safe threshold/i,
    "Streaming unzipper must halt lied-header decompression bomb by actual byte count"
  );
});

await test("Security & Search: safeJsonLd escapes </script> & KnowledgeRepository ignores unrelated Birth query", async () => {
  const { safeJsonLd } = await import("../src/lib/security/sanitize.ts");
  const jsonLd = safeJsonLd({ text: "</script><script>alert(1)</script>&>" });
  assert.strictEqual(jsonLd.includes("</script>"), false);
  assert.ok(jsonLd.includes("\\u003c/script\\u003e"));

  const { KnowledgeRepository } = await import("../src/lib/repositories/knowledgeRepository.ts");
  const unrelated = await KnowledgeRepository.match("Birth certificate online");
  assert.strictEqual(unrelated, null, "KnowledgeRepository must not misroute unsupported Birth certificate to Income Certificate");
});

console.log("\n-------------------------------------------------------");
console.log(`  RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("-------------------------------------------------------\n");

if (failed > 0) {
  process.exit(1);
} else {
  console.log("  All Backend Integration & Excel Import Test Suites Passed! 🎉\n");
}
