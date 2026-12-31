/**
 * MAKKAL AI - Cryptographic Session Signing & Verification
 * Uses HMAC-SHA256 to prevent cookie tampering and role forgery.
 */

import crypto from "node:crypto";
import { adminDb, isStrictProductionRuntime } from "@/lib/firebase/admin";
import {
  getActiveAdminDb,
  tripDevFirestoreBreaker,
  withDevFirestoreTimeout,
} from "@/lib/repositories/firestore-helpers";

const REVOKED_COLLECTION = "_securityRevokedTokens";

const globalForSession = globalThis as unknown as {
  __makkalDevSessionSecret?: string;
  __makkalRevokedTokens?: Map<string, number>;
};

const VALID_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "EDITOR"]);

function getRevokedStore(): Map<string, number> {
  if (!globalForSession.__makkalRevokedTokens) {
    globalForSession.__makkalRevokedTokens = new Map<string, number>();
  }
  return globalForSession.__makkalRevokedTokens;
}

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim().replace(/^["']|["']$/g, "");
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SECURITY_CONFIGURATION_ERROR: SESSION_SECRET must be set (>= 16 chars) in production."
    );
  }

  if (!globalForSession.__makkalDevSessionSecret) {
    globalForSession.__makkalDevSessionSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForSession.__makkalDevSessionSecret;
}

export interface SessionTokenPayload {
  uid: string;
  email: string;
  displayName: string;
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
  department?: string;
  issuedAt: number;
  expiresAt: number;
}

/**
 * Signs a session payload with HMAC-SHA256
 */
export function signSessionToken(payload: SessionTokenPayload): string {
  const json = JSON.stringify(payload);
  const encodedPayload = Buffer.from(json, "utf-8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

/**
 * Revokes an active session token across instances until its natural expiry.
 */
export async function revokeSessionToken(token: string, expiresAt?: number): Promise<void> {
  if (!token || typeof token !== "string") return;
  const revoked = getRevokedStore();
  const digest = crypto.createHash("sha256").update(token).digest("hex");
  const now = Date.now();
  const validUntil = expiresAt && expiresAt > now ? expiresAt : now + 8 * 60 * 60 * 1000;

  if (revoked.size > 500) {
    revoked.forEach((exp, key) => {
      if (exp <= now) revoked.delete(key);
    });
  }
  revoked.set(digest, validUntil);

  const activeDb = getActiveAdminDb();
  if (activeDb) {
    try {
      await withDevFirestoreTimeout(
        activeDb.collection(REVOKED_COLLECTION).doc(digest).set({
          expiresAt: validUntil,
          ttlAt: new Date(validUntil),
          revokedAt: now,
        }),
        "token.revokeSessionToken"
      );
    } catch (err) {
      tripDevFirestoreBreaker("token.revokeSessionToken", err);
      if (isStrictProductionRuntime()) {
        throw new Error(
          `SECURITY_REVOCATION_ERROR: Unable to persist session revocation: ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
      // Local store remains active for non-production instance even if Firestore write fails
    }
  } else if (isStrictProductionRuntime() || !adminDb) {
    if (isStrictProductionRuntime()) {
      throw new Error(
        "SECURITY_REVOCATION_ERROR: Firestore Admin SDK unavailable for session revocation."
      );
    }
  }
}

export async function isSessionTokenRevoked(token: string): Promise<boolean> {
  if (!token || typeof token !== "string") return true;
  const digest = crypto.createHash("sha256").update(token).digest("hex");
  const now = Date.now();
  const localExp = getRevokedStore().get(digest);
  if (localExp && localExp > now) {
    return true;
  }

  const activeDb = getActiveAdminDb();
  if (activeDb) {
    try {
      const snap = await withDevFirestoreTimeout(
        activeDb.collection(REVOKED_COLLECTION).doc(digest).get(),
        "token.isSessionTokenRevoked"
      );
      if (snap.exists) {
        const exp = Number(snap.data()?.expiresAt || 0);
        if (exp > now) {
          getRevokedStore().set(digest, exp);
          return true;
        }
      }
    } catch (err) {
      tripDevFirestoreBreaker("token.isSessionTokenRevoked", err);
      if (isStrictProductionRuntime()) {
        // Fail closed in production so revoked sessions cannot slip through on Firestore errors
        return true;
      }
      // Fall back to local revocation map in non-production if transient read fails
    }
  } else if (isStrictProductionRuntime()) {
    return true;
  }

  return false;
}

export async function verifySessionTokenDistributed(
  token: string
): Promise<SessionTokenPayload | null> {
  const payload = verifySessionToken(token);
  if (!payload) return null;
  if (await isSessionTokenRevoked(token)) {
    return null;
  }
  return payload;
}

/**
 * Verifies the HMAC-SHA256 signature and expiration of a session token
 */
export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token || typeof token !== "string") return null;

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const digest = crypto.createHash("sha256").update(token).digest("hex");
  const revokedExp = getRevokedStore().get(digest);
  if (revokedExp && revokedExp > Date.now()) {
    return null; // Revoked via logout
  }

  let secret: string;
  try {
    secret = getSessionSecret();
  } catch {
    return null;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  const sigBuffer = Buffer.from(signature);
  const expectedSigBuffer = Buffer.from(expectedSignature);

  if (
    sigBuffer.length !== expectedSigBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)
  ) {
    return null;
  }

  try {
    const json = Buffer.from(encodedPayload, "base64url").toString("utf-8");
    const payload: SessionTokenPayload = JSON.parse(json);

    if (
      !payload ||
      typeof payload.uid !== "string" ||
      typeof payload.email !== "string" ||
      !VALID_ROLES.has(payload.role)
    ) {
      return null;
    }

    if (
      typeof payload.expiresAt !== "number" ||
      !Number.isFinite(payload.expiresAt) ||
      payload.expiresAt <= Date.now()
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
