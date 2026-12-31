import { cookies } from "next/headers";
import { CSC_SESSION_COOKIE_NAME } from "@/lib/security/csc-auth";
import { apiSuccess } from "@/lib/api-response";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete(CSC_SESSION_COOKIE_NAME);
  return apiSuccess(null, "Logged out of CSC Partner portal.");
}
