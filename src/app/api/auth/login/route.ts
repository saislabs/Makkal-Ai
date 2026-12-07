import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { adminLoginSchema } from "@/lib/validations/schemas";
import { SESSION_COOKIE_NAME, AdminRole } from "@/lib/firebase/auth";
import { apiSuccess, apiError, apiUnauthorized, apiServerError } from "@/lib/api-response";
import {
  checkLoginRateLimit,
  recordLoginAttempt,
  getClientIp,
} from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { signSessionToken } from "@/lib/security/token";
import { verifyHumanChallenge } from "@/lib/security/challenge";
import { verifyPassword, verifyEmailHmac } from "@/lib/security/password";
import { verifyTotpCode } from "@/lib/security/totp";
import { verifyAppCheckRequest } from "@/lib/security/app-check";
import { adminDb, adminInitError, isStrictProductionRuntime } from "@/lib/firebase/admin";
import { AuditRepository } from "@/lib/repositories/auditRepository";

function cleanEnv(val?: string): string {
  return typeof val === "string" ? val.trim().replace(/^["']|["']$/g, "") : "";
}

export async function POST(req: NextRequest) {
  // 1. CSRF Origin Verification
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  if (isStrictProductionRuntime() && (!adminDb || adminInitError)) {
    return apiError(
      `Server Firebase configuration error: ${adminInitError || "Firebase Admin SDK is not initialized."}`,
      "FIREBASE_ADMIN_UNCONFIGURED",
      503
    );
  }

  // 1.5 Optional/Enforced Firebase App Check verification
  const appCheck = await verifyAppCheckRequest(req);
  if (!appCheck.allowed) {
    return apiError(
      appCheck.reason || "App Check verification failed",
      "APP_CHECK_FAILED",
      appCheck.statusCode || 401
    );
  }

  const clientIp = getClientIp(req);

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }
    const result = adminLoginSchema.safeParse(body);

    if (!result.success) {
      return apiError(
        result.error.issues[0]?.message || "Invalid input",
        "VALIDATION_ERROR",
        400
      );
    }

    const { email, password, challengeToken, challengeAnswer, totpCode } = result.data;
    const normalizedEmail = email.toLowerCase().trim();

    // 2. Brute-Force Rate Limiting & Account Lockout Check
    const rateCheck = await checkLoginRateLimit(clientIp, normalizedEmail);
    if (!rateCheck.success) {
      if (rateCheck.isLocked) {
        return apiError(
          `Account temporarily locked due to multiple failed login attempts. Try again in ${rateCheck.lockedUntilSeconds} seconds.`,
          "ACCOUNT_LOCKED",
          429
        );
      }
      return apiError(
        `Too many login attempts. Please wait ${rateCheck.resetInSeconds} seconds before retrying.`,
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    // 3. Human Verification Challenge Check (prevents automated password cracking)
    const challengeResult = await verifyHumanChallenge(challengeToken, challengeAnswer);
    if (!challengeResult.valid) {
      await recordLoginAttempt(clientIp, normalizedEmail, false);

      await AuditRepository.log({
        adminId: "unauthenticated",
        adminEmail: "[REDACTED]",
        actionType: "LOGIN",
        collectionName: "auth",
        documentId: "challenge",
        details: "Failed human verification challenge",
        actionResult: "FAILURE",
      });

      return apiError(
        challengeResult.reason ||
          "Human verification failed. Please refresh the code and try again.",
        "INVALID_CHALLENGE",
        400
      );
    }

    // 4. Cryptographic Admin Credential Verification (fail-closed; no hardcoded fallbacks)
    const expectedEmailHmac = cleanEnv(process.env.ADMIN_AUTH_EMAIL_HMAC);
    const expectedPasswordHash = cleanEnv(process.env.ADMIN_AUTH_PASSWORD_HASH);
    const sessionSecret = cleanEnv(process.env.SESSION_SECRET);

    if (!expectedEmailHmac || !expectedPasswordHash || !sessionSecret) {
      return apiError(
        "Administrator authentication is not configured on this server.",
        "AUTH_UNCONFIGURED",
        503
      );
    }

    let role: AdminRole | null = null;
    let uid = "";
    let displayName = "";

    const emailMatched = verifyEmailHmac(
      normalizedEmail,
      expectedEmailHmac,
      sessionSecret
    );
    const passwordMatched = verifyPassword(password, expectedPasswordHash);

    // Always evaluate both checks to avoid timing leaks on email existence
    if (emailMatched && passwordMatched) {
      role = "SUPER_ADMIN";
      displayName = "Platform Administrator";
      uid = "super-admin-01";
    }

    // 5. Authentication Failure Handling
    if (!role) {
      await recordLoginAttempt(clientIp, normalizedEmail, false);

      await AuditRepository.log({
        adminId: "unauthenticated",
        adminEmail: "[REDACTED]",
        actionType: "LOGIN",
        collectionName: "auth",
        documentId: "session",
        details: "Failed admin login attempt rejected",
        actionResult: "FAILURE",
      });

      return apiUnauthorized("Invalid administrator credentials");
    }

    // 5.5 Optional Multi-Factor Authentication (TOTP) when ADMIN_TOTP_SECRET is configured
    const totpSecret = cleanEnv(process.env.ADMIN_TOTP_SECRET);
    if (totpSecret) {
      if (!totpCode) {
        return apiError(
          "Multi-factor authentication required. Enter the 6-digit code from your authenticator app.",
          "MFA_REQUIRED",
          403
        );
      }
      if (!verifyTotpCode(totpSecret, totpCode)) {
        await recordLoginAttempt(clientIp, normalizedEmail, false);
        await AuditRepository.log({
          adminId: uid,
          adminEmail: "[REDACTED]",
          actionType: "LOGIN",
          collectionName: "auth",
          documentId: "mfa",
          details: "Failed MFA TOTP verification attempt",
          actionResult: "FAILURE",
        });
        return apiUnauthorized("Invalid authenticator verification code");
      }
    }

    // Reset rate limiter on successful authentication
    await recordLoginAttempt(clientIp, normalizedEmail, true);

    // 6. Generate Cryptographically Signed HMAC Session Token (persistent 365-day window until explicit logout)
    const PERSISTENT_SESSION_SECONDS = 365 * 24 * 60 * 60;
    const sessionExpiry = Date.now() + PERSISTENT_SESSION_SECONDS * 1000;
    const sessionToken = signSessionToken({
      uid,
      email: normalizedEmail,
      displayName,
      role,
      issuedAt: Date.now(),
      expiresAt: sessionExpiry,
    });

    // 7. Set HttpOnly, Secure (in production or on HTTPS), SameSite Cookie
    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" || isHttps,
      sameSite: "lax",
      maxAge: PERSISTENT_SESSION_SECONDS,
      path: "/",
    });

    // 8. Record non-identifying session event (zero IP or email persisted)
    await AuditRepository.log({
      adminId: uid,
      adminEmail: "[REDACTED]",
      actionType: "LOGIN",
      collectionName: "auth",
      documentId: uid,
      details: `Administrator session authenticated (${role})`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(
      {
        uid,
        displayName,
        role,
        expiresAt: sessionExpiry,
      },
      "Authentication successful"
    );
  } catch (error: any) {
    return apiServerError("Authentication service error", error?.message);
  }
}
