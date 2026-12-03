import { NextRequest } from "next/server";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, parsePositiveInt } from "@/lib/security/admin-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await authorizeAdmin("ADMIN");
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const limit = parsePositiveInt(searchParams.get("limit"), 50, 200);

    const logs = await AuditRepository.list(limit);
    return apiSuccess(logs, "Audit logs retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve audit logs", err?.message);
  }
}
