/**
 * MAKKAL AI – Server-Side Firebase App Check Verification
 *
 * Enforcement roll-out:
 * - When `X-Firebase-AppCheck` header is present and Admin App Check is configured,
 *   the token is ALWAYS verified cryptographically (forged/expired tokens fail with 401).
 * - When `APP_CHECK_ENFORCED=true`, missing tokens are rejected (401/503 fail-closed).
 * - While rolling out App Check in non-enforced mode (`APP_CHECK_ENFORCED !== "true"`),
 *   requests without a client token remain permitted so legitimate citizen traffic is not broken
 *   before client reCAPTCHA Enterprise keys are provisioned.
 */

import { NextRequest } from "next/server";
import { adminAppCheck } from "@/lib/firebase/admin";

export interface AppCheckResult {
  allowed: boolean;
  verified: boolean;
  mode: "enforced" | "monitor";
  statusCode?: 401 | 503;
  reason?: string;
}

export interface AppCheckVerifier {
  verifyToken: (token: string) => Promise<unknown>;
}

export async function verifyAppCheckRequest(
  req: NextRequest | Request,
  verifier: AppCheckVerifier | null = adminAppCheck
): Promise<AppCheckResult> {
  const enforced = process.env.APP_CHECK_ENFORCED === "true";
  const mode: "enforced" | "monitor" = enforced ? "enforced" : "monitor";
  const token = req.headers.get("x-firebase-appcheck")?.trim();

  if (!token) {
    if (!enforced) {
      return { allowed: true, verified: false, mode };
    }
    return {
      allowed: false,
      verified: false,
      mode,
      statusCode: verifier ? 401 : 503,
      reason: verifier
        ? "Firebase App Check token required."
        : "App Check enforcement active, but Firebase Admin SDK is not initialized.",
    };
  }

  if (!verifier) {
    if (!enforced) {
      return { allowed: true, verified: false, mode };
    }
    return {
      allowed: false,
      verified: false,
      mode,
      statusCode: 503,
      reason: "Firebase Admin App Check verifier is unavailable.",
    };
  }

  try {
    await verifier.verifyToken(token);
    return { allowed: true, verified: true, mode };
  } catch {
    return {
      allowed: false,
      verified: false,
      mode,
      statusCode: 401,
      reason: "Invalid or expired Firebase App Check token.",
    };
  }
}
