import { NextRequest } from "next/server";
import { requireAdminRole } from "@/lib/firebase/auth";
import { FeedbackRepository } from "@/lib/repositories/feedbackRepository";
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from "@/lib/api-response";

export async function GET() {
  try {
    await requireAdminRole("EDITOR");
  } catch (err: any) {
    if (err.message.includes("UNAUTHORIZED")) return apiUnauthorized();
    if (err.message.includes("FORBIDDEN")) return apiForbidden(err.message);
    return apiServerError();
  }

  try {
    const feedbackList = await FeedbackRepository.list();
    return apiSuccess(feedbackList, "Citizen feedback retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve citizen feedback", err?.message);
  }
}
