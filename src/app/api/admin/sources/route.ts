import { NextRequest } from "next/server";
import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { sourceFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const sources = await SourceRepository.list();
    return apiSuccess(sources, "Government sources retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve government sources", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "ADMIN", sourceFormSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const created = await SourceRepository.create({
      name: sanitizeText(data.name),
      department: sanitizeText(data.department),
      official_url: data.official_url,
      status: data.status ?? "active",
      last_scraped_or_verified: new Date().toISOString().split("T")[0],
      verified_services_count: 0,
    });
    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "CREATE",
      collectionName: "governmentSources",
      documentId: created.id,
      details: `Registered government source: ${created.name}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess(created, "Source registered successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to register source", err?.message);
  }
}
