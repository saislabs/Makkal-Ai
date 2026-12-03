import assert from "node:assert/strict";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { FeedbackRepository } from "@/lib/repositories/feedbackRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { AIRepository } from "@/lib/repositories/aiRepository";
import { KnowledgeRepository } from "@/lib/repositories/knowledgeRepository";
import { detectLanguage, generateRAGChatResponse } from "@/lib/ai/gemini";
import { feedbackSchema, serviceFormSchema } from "@/lib/validations/schemas";

const pendingSuites: Promise<void>[] = [];
function describe(name: string, fn: () => void) {
  fn();
}
function it(name: string, fn: () => void | Promise<void>) {
  pendingSuites.push(Promise.resolve().then(() => fn()));
}
function expect(actual: any) {
  return {
    toBeDefined: () => assert.notStrictEqual(actual, undefined),
    toBe: (expected: any) => assert.strictEqual(actual, expected),
    toBeGreaterThan: (n: number) => assert.ok(actual > n),
    toBeGreaterThanOrEqual: (n: number) => assert.ok(actual >= n),
    toContain: (needle: string) => assert.ok(String(actual).includes(needle)),
  };
}

describe("MAKKAL AI - Public & Admin Backend Test Suite", () => {
  describe("1. Public Repositories & Data Retrieval", () => {
    it("should retrieve published services with pagination and metadata", async () => {
      const res = await ServiceRepository.list({ page: 1, pageSize: 5, onlyPublished: true });
      expect(res.services).toBeDefined();
      expect(res.services.length).toBeGreaterThan(0);
      expect(res.total).toBeGreaterThanOrEqual(res.services.length);
      expect(res.page).toBe(1);
      expect(res.pageSize).toBe(5);
    });

    it("should find service by slug and ID", async () => {
      const service = await ServiceRepository.getBySlug("income-certificate");
      expect(service).toBeDefined();
      expect(service?.title_en).toBe("Income Certificate");
      expect(service?.fee_amount).toBe(60);
      expect(service?.official_url).toContain("tn.gov.in");

      const byId = await ServiceRepository.getById(service!.id);
      expect(byId?.slug).toBe("income-certificate");
    });

    it("should search services in both English and Tamil", async () => {
      const enSearch = await ServiceRepository.list({ search: "Income" });
      expect(enSearch.services.some((s) => s.slug === "income-certificate")).toBe(true);

      const taSearch = await ServiceRepository.list({ search: "வருமானம்" });
      expect(taSearch.services.some((s) => s.slug === "income-certificate")).toBe(true);
    });

    it("should list active welfare schemes", async () => {
      const schemes = await SchemeRepository.list();
      expect(schemes.length).toBeGreaterThan(0);
      const kmut = await SchemeRepository.getBySlug("kalaignar-magalir-urimai-thittam");
      expect(kmut).toBeDefined();
      expect(kmut?.benefit_en).toContain("₹1,000");
    });

    it("should retrieve categories and government sources", async () => {
      const categories = await CategoryRepository.list();
      expect(categories.length).toBeGreaterThan(0);

      const sources = await SourceRepository.list();
      expect(sources.length).toBeGreaterThan(0);
      expect(sources.some((s) => s.official_url.includes("tnesevai.tn.gov.in"))).toBe(true);
    });
  });

  describe("2. Admin Workflows, Audit Logs & Validation", () => {
    it("should validate service payload with Zod schema", () => {
      const validPayload = {
        title_en: "Legal Heir Certificate",
        title_ta: "வாரிசுச் சான்றிதழ்",
        department_en: "Revenue and Disaster Management Department",
        department_ta: "வருவாய் மற்றும் பேரிடர் மேலாண்மைத் துறை",
        category_id: "services",
        short_desc_en: "Certificate establishing legal heirs for property and death claims.",
        short_desc_ta: "வாரிசுரிமை நிறுவ பயன்படும் வருவாய்த் துறை சான்றிதழ்.",
        detailed_desc_en: "Issued by Tahsildar within 15 days following inquiry and verification.",
        detailed_desc_ta: "வட்டாட்சியர் விசாரணைக்குப் பின் 15 நாட்களில் வழங்கப்படும்.",
        fee_amount: 60,
        fee_en: "₹60",
        fee_ta: "₹60",
        processing_time_en: "15 Days",
        processing_time_ta: "15 நாட்கள்",
        official_url: "https://www.tnesevai.tn.gov.in",
        source_reference: "Revenue Department G.O. Ms 214",
        status: "published" as const,
      };

      const result = serviceFormSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it("should reject invalid service payload (invalid URL)", () => {
      const invalidPayload = {
        title_en: "AB", // too short
        title_ta: "அ",
        official_url: "not-a-url",
      };

      const result = serviceFormSchema.safeParse(invalidPayload);
      expect(result.success).toBe(false);
    });

    it("should record audit logs when services are created and status updated", async () => {
      const testService = await ServiceRepository.create(
        {
          slug: "test-service-" + Date.now(),
          title_en: "Test Verification Service",
          title_ta: "சோதனைச் சேவை",
          department_en: "Revenue Department",
          department_ta: "வருவாய்த் துறை",
          category_id: "services",
          category_en: "Certificates",
          category_ta: "சான்றிதழ்கள்",
          short_desc_en: "Service created for automated integration testing.",
          short_desc_ta: "தானியங்கி சோதனைக்காக உருவாக்கப்பட்ட சேவை.",
          detailed_desc_en: "Detailed description of the test service.",
          detailed_desc_ta: "சோதனை சேவையின் விரிவான விவரம்.",
          fee_amount: 0,
          fee_en: "FREE",
          fee_ta: "இலவசம்",
          processing_time_en: "Immediate",
          processing_time_ta: "உடனடி",
          official_url: "https://www.tn.gov.in",
          source_reference: "Admin Test Suite Order 01",
          status: "pending_verification",
          is_popular: false,
          icon_name: "FileCheck",
          eligibility_en: ["Resident of Tamil Nadu"],
          eligibility_ta: ["தமிழ்நாடு குடிமகன்"],
          required_documents: [{ id: "doc-1", name_en: "Aadhaar Card", name_ta: "ஆதார் அட்டை", mandatory: true, description_en: "Identity proof", description_ta: "அடையாளச் சான்று" }],
          steps: [{ step: 1, title_en: "Apply Online", title_ta: "விண்ணப்பிக்க", desc_en: "Submit via portal", desc_ta: "போர்ட்டலில் சமர்ப்பிக்க", is_online: true }],
          portal_name_en: "e-Sevai Portal",
          portal_name_ta: "இ-சேவை தளம்",
          verification_date: "2025-04-16",
          verified_by: "GovTech Officer",
          last_verified_date: "2025-04-16",
        },
        "tester@makkal.tn.gov.in"
      );

      expect(testService.id).toBeDefined();

      // Check status update
      const updated = await ServiceRepository.setPublishStatus(
        testService.id,
        "published",
        "supervisor@makkal.tn.gov.in"
      );
      expect(updated?.status).toBe("published");

      // Check audit logs
      const logs = await AuditRepository.list(10);
      expect(logs.length).toBeGreaterThan(0);
      expect(logs.some((l) => l.documentId === testService.id)).toBe(true);
    });
  });

  describe("3. Citizen Feedback & Interaction", () => {
    it("should validate and create citizen feedback", async () => {
      const fbData = {
        citizen_name: "Karthik Subramanian",
        contact: "9876543210",
        service_topic: "Income Certificate",
        feedback_text: "The step-by-step guidance made applying at the e-Sevai centre very straightforward.",
        rating: 5,
      };

      const parsed = feedbackSchema.safeParse(fbData);
      expect(parsed.success).toBe(true);

      const created = await FeedbackRepository.create(fbData);
      expect(created.id).toBeDefined();
      expect(created.status).toBe("pending");

      const reviewed = await FeedbackRepository.updateStatus(created.id, "reviewed");
      expect(reviewed?.status).toBe("reviewed");
    });
  });

  describe("4. Gemini AI RAG & Grounded Retrieval", () => {
    it("should accurately detect language", () => {
      expect(detectLanguage("வருமானச் சான்றிதழ் பெறுவது எப்படி?")).toBe("ta");
      expect(detectLanguage("How do I update my Aadhaar address?")).toBe("en");
      expect(detectLanguage("Aadhaar அட்டை")).toBe("ta");
    });

    it("should retrieve grounded response for Income Certificate in Tamil", async () => {
      const res = await generateRAGChatResponse("வருமானச் சான்றிதழ் எப்படி பெறுவது?", "ta");
      expect(res.role).toBe("assistant");
      expect(res.content).toBeDefined();
      expect(res.verified_date).toBeDefined();
      expect(res.source_citations).toBeDefined();
      expect(res.source_citations!.length).toBeGreaterThan(0);
      expect(res.source_citations![0].url).toContain("tn.gov.in");
    });

    it("should retrieve grounded response for Kalaignar Magalir Urimai Thittam in English", async () => {
      const res = await generateRAGChatResponse("Who is eligible for Kalaignar Magalir Urimai Thittam?", "en");
      expect(res.role).toBe("assistant");
      expect(res.content.toLowerCase()).toContain("women");
      expect(res.suggested_actions).toBeDefined();
    });

    it("should enforce zero-retention policy on conversation history and AI feedback", async () => {
      const convId = "test-conv-" + Date.now();
      await AIRepository.saveMessage(
        convId,
        {
          id: "m-1",
          role: "user",
          content: "Hello",
          timestamp: "Just now",
        },
        "en"
      );

      const history = await AIRepository.getHistory(convId);
      expect(history.length).toBe(0);

      await AIRepository.saveFeedback({
        messageId: "m-1",
        conversationId: convId,
        type: "liked",
      });
    });
  });
});
