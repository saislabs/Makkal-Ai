import { NextRequest } from "next/server";
import { z } from "zod";
import { VisitorAnalyticsRepository } from "@/lib/repositories/visitorAnalyticsRepository";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { apiError, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";

const telemetrySchema = z.object({
  sessionId: z.string().trim().min(6).max(80),
  path: z.string().trim().min(1).max(160),
  deltaSeconds: z.number().min(0).max(60).default(0),
  isNewPageView: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid telemetry payload", "INVALID_JSON", 400);
    }

    const parsed = telemetrySchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten());
    }

    // Never track admin or private CSC console internal pages
    if (
      parsed.data.path.startsWith("/admin") ||
      parsed.data.path.startsWith("/csc/dashboard")
    ) {
      return apiSuccess({ recorded: false });
    }

    await VisitorAnalyticsRepository.recordHeartbeat(parsed.data);
    return apiSuccess({ recorded: true });
  } catch (err) {
    return apiServerError("Telemetry error", err);
  }
}
