import { NextRequest } from "next/server";
import { SettingsRepository } from "@/lib/repositories/settingsRepository";
import { settingsFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { AuditRepository } from "@/lib/repositories/auditRepository";

export async function GET() {
  const auth = await authorizeAdmin("ADMIN");
  if (auth.error) return auth.error;

  try {
    const settings = await SettingsRepository.get();
    return apiSuccess(settings, "Platform settings retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve platform settings", err?.message);
  }
}

export async function PUT(req: NextRequest) {
  const guard = await guardAdminMutation(req, "SUPER_ADMIN", settingsFormSchema.strict());
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const updated = await SettingsRepository.update(data);
    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "UPDATE",
      collectionName: "systemSettings",
      documentId: "general",
      newVersion: updated,
      details: "Updated platform integrity settings",
      actionResult: "SUCCESS",
    });
    return apiSuccess(updated, "Platform settings updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update platform settings", err?.message);
  }
}
