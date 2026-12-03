import { DepartmentRepository } from "@/lib/repositories/departmentRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";

export async function GET() {
  try {
    const departments = await DepartmentRepository.list();
    return apiSuccess(departments, "Government departments retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve departments", err?.message);
  }
}
