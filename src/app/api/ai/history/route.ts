import { NextRequest } from "next/server";
import { apiError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const clientIp = getClientIp(req);
  const limit = await checkRateLimit(`ai_history:${clientIp}`, 30, 60 * 1000);
  if (!limit.success) {
    return apiError("Too many requests", "RATE_LIMIT_EXCEEDED", 429);
  }

  const { searchParams } = new URL(req.url);
  const conversationId = (searchParams.get("conversationId") || "").trim();

  if (!conversationId || !/^[a-zA-Z0-9_-]{1,100}$/.test(conversationId)) {
    return apiError("Valid conversationId query parameter is required", "BAD_REQUEST", 400);
  }

  return new Response(
    JSON.stringify({
      success: true,
      data: { conversationId, messages: [] },
      message: "Zero-retention privacy mode: conversation history is never stored",
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
