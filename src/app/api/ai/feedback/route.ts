import { NextRequest } from "next/server";
import { AIRepository } from "@/lib/repositories/aiRepository";
import { aiFeedbackSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiServerError, apiValidationError } from "@/lib/api-response";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { sanitizeText, scrubPII } from "@/lib/security/sanitize";
import { verifyAppCheckRequest } from "@/lib/security/app-check";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const appCheck = await verifyAppCheckRequest(req);
  if (!appCheck.allowed) {
    return apiError(
      appCheck.reason || "App Check verification failed",
      "APP_CHECK_FAILED",
      appCheck.statusCode || 401
    );
  }

  const rateLimit = await checkRateLimit(`ai_fb:${getClientIp(req)}`, 20, 60 * 1000);
  if (!rateLimit.success) {
    return apiError("Too many feedback requests", "RATE_LIMIT_EXCEEDED", 429);
  }

  try {
    const body = await req.json();
    const parsed = aiFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten());
    }

    await AIRepository.saveFeedback({
      messageId: parsed.data.messageId,
      conversationId: parsed.data.conversationId,
      type: parsed.data.type,
      comment: parsed.data.comment ? scrubPII(sanitizeText(parsed.data.comment)) : undefined,
    });

    return apiSuccess(
      { messageId: parsed.data.messageId, type: parsed.data.type },
      "AI response feedback recorded"
    );
  } catch (err: any) {
    return apiServerError("Failed to record AI feedback", err?.message);
  }
}
