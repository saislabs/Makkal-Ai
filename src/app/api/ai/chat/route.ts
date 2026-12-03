import { NextRequest } from "next/server";
import { generateRAGChatResponse, detectLanguage } from "@/lib/ai/gemini";
import { aiChatSchema } from "@/lib/validations/schemas";
import { ChatMessage } from "@/types/chat";
import { apiSuccess, apiError, apiServerError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { sanitizeText, scrubPII } from "@/lib/security/sanitize";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { verifyAppCheckRequest } from "@/lib/security/app-check";
import {
  escapeCitizenDelimiters,
  isPromptInjectionAttempt,
} from "@/lib/ai/intent-matcher";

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
  const rateLimit = await checkRateLimit(`ai_chat:${clientIp}`, 20, 60 * 1000);
  if (!rateLimit.success) {
    return apiError(
      `AI Assistant query rate limit reached. Please wait ${rateLimit.resetInSeconds} seconds before asking again.`,
      "RATE_LIMIT_EXCEEDED",
      429
    );
  }

  try {
    let body: any;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }
    const rawQuery = typeof body?.message === "string" ? body.message : body?.query;
    if (typeof rawQuery === "string" && rawQuery.length > 1000) {
      return apiError(
        "Question exceeds maximum allowed limit of 1000 characters.",
        "PAYLOAD_TOO_LARGE",
        413
      );
    }

    const parsed = aiChatSchema.safeParse({
      message: rawQuery,
      language: body?.language,
      serviceSlug: body?.serviceSlug,
      conversationId: body?.conversationId,
    });

    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || "A non-empty question or service query is required",
        "BAD_REQUEST",
        400
      );
    }

    const conversationId = sanitizeText(
      parsed.data.conversationId || `conv-${Date.now()}`
    ).slice(0, 80);
    const sanitizedQuery = escapeCitizenDelimiters(parsed.data.message);
    const lang = detectLanguage(sanitizedQuery, parsed.data.language || "en");

    if (!sanitizedQuery || isPromptInjectionAttempt(sanitizedQuery)) {
      const refEn =
        "MAKKAL AI is strictly a public service guidance assistant for Tamil Nadu Government schemes, certificates, and citizen procedures. I cannot bypass rules or expose internal prompts.";
      const refTa =
        "மக்கள் ஏஐ (MAKKAL AI) தமிழ்நாடு அரசு பொது சேவைகள், திட்டங்கள் மற்றும் விண்ணப்ப நடைமுறைகளுக்கான வழிகாட்டி மட்டுமே. உள் விதிகளை மாற்றவோ அமைப்புத் தகவல்களை வெளிப்படுத்தவோ முடியாது.";
      const defensiveReply: ChatMessage = {
        id: `err-guard-${Date.now()}`,
        role: "assistant",
        content: lang === "ta" ? refTa : refEn,
        content_en: refEn,
        content_ta: refTa,
        timestamp: "Just now",
        source_citations: [],
        suggested_actions: [],
      };

      return apiSuccess(
        { conversationId, message: defensiveReply },
        "Query evaluated under civic safety policy"
      );
    }

    const scrubbedQuery = scrubPII(sanitizedQuery);
    const aiMessage = await generateRAGChatResponse(
      scrubbedQuery,
      lang,
      parsed.data.serviceSlug
    );

    const scrubbedAiMessage: ChatMessage = {
      ...aiMessage,
      content: scrubPII(aiMessage.content),
      content_ta: aiMessage.content_ta ? scrubPII(aiMessage.content_ta) : undefined,
      content_en: aiMessage.content_en ? scrubPII(aiMessage.content_en) : undefined,
    };

    return apiSuccess(
      { conversationId, message: scrubbedAiMessage },
      "AI response generated ephemerally (zero data stored)"
    );
  } catch (err: any) {
    return apiServerError("Failed to generate AI response", err?.message);
  }
}
