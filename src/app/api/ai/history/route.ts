import { NextRequest } from "next/server";
import { apiSuccess, apiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");

  if (!conversationId) {
    return apiError("conversationId query parameter is required", "BAD_REQUEST", 400);
  }

  return apiSuccess(
    { conversationId, messages: [] },
    "Zero-retention privacy mode: conversation history is never stored"
  );
}
