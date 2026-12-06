import { NextRequest } from "next/server";
import { DocumentRepository } from "@/lib/repositories/documentRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { documentFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const docs = await DocumentRepository.list();
    return apiSuccess(docs, "Document checklist master retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve documents", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "ADMIN", documentFormSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const created = await DocumentRepository.create({
      name_en: sanitizeText(data.name_en),
      name_ta: sanitizeText(data.name_ta),
      type: sanitizeText(data.type),
      formats: sanitizeText(data.formats || "PDF"),
      max_size_kb: data.max_size_kb ?? 2048,
    });
    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "CREATE",
      collectionName: "documents",
      documentId: created.id,
      details: `Created document: ${created.name_en}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess(created, "Document created successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to create document", err?.message);
  }
}
