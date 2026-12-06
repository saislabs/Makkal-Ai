import { NextRequest, NextResponse } from "next/server";
import { createHumanChallenge } from "@/lib/security/challenge";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { adminDb, adminInitError, isStrictProductionRuntime } from "@/lib/firebase/admin";
import { apiError, apiServerError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (isStrictProductionRuntime() && (!adminDb || adminInitError)) {
      return apiError(
        `Server Firebase configuration error: ${adminInitError || "Firebase Admin SDK is not initialized."}`,
        "FIREBASE_ADMIN_UNCONFIGURED",
        503
      );
    }

    const clientIp = getClientIp(req);
    const limit = await checkRateLimit(`auth-challenge:${clientIp}`, 30, 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        {
          success: false,
          error: "RATE_LIMIT_EXCEEDED",
          message: `Too many challenge requests. Wait ${limit.resetInSeconds}s.`,
        },
        { status: 429 }
      );
    }

    const challenge = createHumanChallenge();

    return NextResponse.json(
      {
        success: true,
        data: challenge,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.includes("SECURITY_CONFIGURATION_ERROR")) {
      return apiError(
        "Server challenge secret is not configured. Set CHALLENGE_SECRET or SESSION_SECRET (>= 16 chars).",
        "CHALLENGE_UNCONFIGURED",
        503
      );
    }
    return apiServerError("Unable to initialize security verification challenge", msg);
  }
}
