import { NextRequest, NextResponse } from "next/server";
import { createHumanChallenge } from "@/lib/security/challenge";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { apiServerError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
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
    return apiServerError("Unable to initialize security verification challenge", err?.message);
  }
}
