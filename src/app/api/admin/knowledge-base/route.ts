import { NextRequest } from "next/server";
import { KnowledgeRepository } from "@/lib/repositories/knowledgeRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { knowledgeFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const records = await KnowledgeRepository.list();
    return apiSuccess(records, "Knowledge base retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve knowledge base", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "EDITOR", knowledgeFormSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const safeStatus =
      admin.role === "SUPER_ADMIN"
        ? (data.verification_status ?? "published")
        : "pending_verification";

    const created = await KnowledgeRepository.create({
      query_pattern: sanitizeText(data.query_pattern),
      answer_ta: sanitizeText(data.answer_ta),
      answer_en: sanitizeText(data.answer_en),
      language: data.language ?? "Bilingual",
      related_service: sanitizeText(data.related_service || "General"),
      source_reference: sanitizeText(data.source_reference || "Official TN Gazette"),
      official_url: data.official_url,
      verification_status: safeStatus,
      last_updated: new Date().toISOString().split("T")[0],
    });

    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "CREATE",
      collectionName: "knowledgeBase",
      documentId: created.id,
      details: `Created knowledge record: ${created.query_pattern}`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(created, "Knowledge record created successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to create knowledge record", err?.message);
  }
}
