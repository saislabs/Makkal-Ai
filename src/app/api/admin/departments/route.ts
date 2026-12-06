import { NextRequest } from "next/server";
import { DepartmentRepository } from "@/lib/repositories/departmentRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { departmentFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const departments = await DepartmentRepository.list();
    return apiSuccess(departments, "Departments retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve departments", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "ADMIN", departmentFormSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const created = await DepartmentRepository.create({
      name_en: sanitizeText(data.name_en),
      name_ta: sanitizeText(data.name_ta),
      ...(data.code ? { code: sanitizeText(data.code) } : {}),
      ...(data.website_url ? { website_url: data.website_url } : {}),
      services_count: 0,
    });
    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "CREATE",
      collectionName: "departments",
      documentId: created.id,
      details: `Created department: ${created.name_en}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess(created, "Department created successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to create department", err?.message);
  }
}
