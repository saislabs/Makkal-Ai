import { NextRequest } from "next/server";
import { feedbackSchema } from "@/lib/validations/schemas";
import { FeedbackRepository } from "@/lib/repositories/feedbackRepository";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { sanitizeText, scrubPII } from "@/lib/security/sanitize";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { verifyAppCheckRequest } from "@/lib/security/app-check";

function maskContactInfo(raw: string): string {
  const cleaned = sanitizeText(raw).trim();
  if (!cleaned) return "";
  if (cleaned.includes("@")) {
    const [local, domain] = cleaned.split("@");
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}***@${domain}`;
  }
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length >= 6) {
    return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
  }
  return cleaned.slice(0, 2) + "***";
}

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

  const clientIp = getClientIp(req);

  // 1. Rate Limiting: Max 5 feedback submissions per 10 minutes per IP
  const rateLimit = await checkRateLimit(`feedback:${clientIp}`, 5, 10 * 60 * 1000);
  if (!rateLimit.success) {
    return apiError(
      `Feedback submission limit reached. Please wait ${rateLimit.resetInSeconds} seconds before submitting again.`,
      "RATE_LIMIT_EXCEEDED",
      429
    );
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }
    const validated = feedbackSchema.safeParse(body);

    if (!validated.success) {
      return apiError(
        validated.error.issues[0]?.message || "Invalid feedback submission",
        "VALIDATION_ERROR",
        422,
        validated.error.flatten()
      );
    }

    // 2. Input Sanitization & PII Scrubbing
    const sanitizedData = {
      ...validated.data,
      citizen_name: scrubPII(sanitizeText(validated.data.citizen_name)).slice(0, 100),
      contact: maskContactInfo(validated.data.contact).slice(0, 100),
      service_topic: sanitizeText(validated.data.service_topic).slice(0, 150),
      feedback_text: scrubPII(
        sanitizeText(validated.data.feedback_text)
      ).slice(0, 2000),
    };

    const created = await FeedbackRepository.create(sanitizedData);
    return apiSuccess(
      {
        id: created.id,
        status: created.status,
        date: created.date,
      },
      "Thank you! Your feedback has been submitted to the platform administration.",
      undefined,
      201
    );
  } catch (err: any) {
    return apiServerError("Failed to submit feedback", err?.message);
  }
}
