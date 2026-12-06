import { NextRequest } from "next/server";
import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { safeOutboundProbe } from "@/lib/security/ssrf";

interface Context {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(req: NextRequest, { params }: Context) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const auth = await authorizeAdmin("ADMIN");
  if (auth.error) return auth.error;
  const admin = auth.admin;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid source ID format", "BAD_REQUEST", 400);

  try {
    const source = await SourceRepository.getById(id);
    if (!source) return apiNotFound(`Source ${id} not found`);

    const probe = await safeOutboundProbe(source.official_url, {
      method: "HEAD",
      maxRedirects: 4,
      timeoutMs: 5000,
      maxBytes: 64 * 1024,
    });

    const safeUrl = probe.finalUrl || source.official_url;
    let newStatus: "active" | "needs_review" | "broken" = "active";
    const httpStatus: number | null = probe.statusCode ?? null;

    if (probe.blockedReason) {
      newStatus = "broken";
    } else if (!probe.ok || probe.networkError) {
      newStatus = "needs_review";
    } else if (httpStatus !== null && httpStatus >= 400 && httpStatus !== 405 && httpStatus !== 403) {
      newStatus = "needs_review";
    }

    const updated = await SourceRepository.update(id, {
      last_scraped_or_verified: new Date().toISOString().split("T")[0],
      status: newStatus,
    });

    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "VERIFY",
      collectionName: "governmentSources",
      documentId: id,
      details: `Audited source: ${source.name} (${safeUrl || "invalid URL"}) -> status=${newStatus}${httpStatus ? ` HTTP ${httpStatus}` : ""}`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(updated, `Source audited (status: ${newStatus})`);
  } catch (err: any) {
    return apiServerError("Failed to audit source", err?.message);
  }
}
