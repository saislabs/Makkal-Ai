/**
 * MAKKAL AI - Distributed Rate Limiter & Brute-Force Protection
 * Uses atomic Firestore transactions (`_securityRateLimits`) across serverless instances,
 * with local in-memory fallback/mirror for offline dev and unit tests.
 */

import crypto from "node:crypto";
import { isStrictProductionRuntime } from "@/lib/firebase/admin";
import {
  getActiveAdminDb,
  tripDevFirestoreBreaker,
  withDevFirestoreTimeout,
} from "@/lib/repositories/firestore-helpers";

interface RateLimitRecord {
  count: number;
  firstRequestTime: number;
  lockedUntil?: number;
  expiresAt?: number;
  ttlAt?: Date;
}

const RATE_LIMIT_COLLECTION = "_securityRateLimits";

function hashRateLimitKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

const globalForRateLimit = globalThis as unknown as {
  __makkalRateLimitStore?: Map<string, RateLimitRecord>;
};

const store =
  globalForRateLimit.__makkalRateLimitStore ??
  (globalForRateLimit.__makkalRateLimitStore = new Map<string, RateLimitRecord>());

const MAX_LOCAL_ENTRIES = 5000;

function pruneLocalStore(now: number) {
  store.forEach((record, key) => {
    if (record.lockedUntil && record.lockedUntil > now) return;
    if (now - record.firstRequestTime > 60 * 60 * 1000) {
      store.delete(key);
    }
  });
  if (store.size > MAX_LOCAL_ENTRIES) {
    const excess = store.size - MAX_LOCAL_ENTRIES;
    let removed = 0;
    for (const k of store.keys()) {
      store.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

setInterval(() => {
  pruneLocalStore(Date.now());
}, 10 * 60 * 1000).unref();

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetInSeconds: number;
  isLocked?: boolean;
  lockedUntilSeconds?: number;
}

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_EMAIL_MAX_ATTEMPTS = 12;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function evaluateEmailLockRecord(record: RateLimitRecord | undefined, now: number): RateLimitResult {
  if (!record) {
    return {
      success: true,
      remaining: LOGIN_EMAIL_MAX_ATTEMPTS,
      resetInSeconds: Math.ceil(LOGIN_WINDOW_MS / 1000),
    };
  }
  if (record.lockedUntil && record.lockedUntil > now) {
    const lockedUntilSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      success: false,
      remaining: 0,
      resetInSeconds: lockedUntilSeconds,
      isLocked: true,
      lockedUntilSeconds,
    };
  }
  if (now - record.firstRequestTime > LOGIN_WINDOW_MS) {
    return {
      success: true,
      remaining: LOGIN_EMAIL_MAX_ATTEMPTS,
      resetInSeconds: Math.ceil(LOGIN_WINDOW_MS / 1000),
    };
  }
  if (record.count >= LOGIN_EMAIL_MAX_ATTEMPTS) {
    const resetInSeconds = Math.ceil((record.firstRequestTime + LOGIN_WINDOW_MS - now) / 1000);
    return {
      success: false,
      remaining: 0,
      resetInSeconds,
      isLocked: true,
      lockedUntilSeconds: resetInSeconds,
    };
  }
  return {
    success: true,
    remaining: Math.max(0, LOGIN_EMAIL_MAX_ATTEMPTS - record.count),
    resetInSeconds: Math.ceil((record.firstRequestTime + LOGIN_WINDOW_MS - now) / 1000),
  };
}

function checkRateLimitInMemory(
  key: string,
  maxLimit: number,
  windowMs: number,
  now: number
): RateLimitResult {
  const record = store.get(key);

  if (!record) {
    if (store.size >= MAX_LOCAL_ENTRIES) pruneLocalStore(now);
    store.set(key, { count: 1, firstRequestTime: now, expiresAt: now + windowMs });
    return {
      success: true,
      remaining: maxLimit - 1,
      resetInSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (record.lockedUntil && record.lockedUntil > now) {
    const lockedUntilSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      success: false,
      remaining: 0,
      resetInSeconds: lockedUntilSeconds,
      isLocked: true,
      lockedUntilSeconds,
    };
  }

  if (now - record.firstRequestTime > windowMs) {
    store.set(key, { count: 1, firstRequestTime: now, expiresAt: now + windowMs });
    return {
      success: true,
      remaining: maxLimit - 1,
      resetInSeconds: Math.ceil(windowMs / 1000),
    };
  }

  record.count += 1;
  record.expiresAt = record.firstRequestTime + windowMs;
  const remaining = Math.max(0, maxLimit - record.count);
  const resetInSeconds = Math.ceil((record.firstRequestTime + windowMs - now) / 1000);

  if (record.count > maxLimit) {
    return {
      success: false,
      remaining: 0,
      resetInSeconds,
    };
  }

  return {
    success: true,
    remaining,
    resetInSeconds,
  };
}

/**
 * Atomic distributed sliding-window rate limiter.
 */
export async function checkRateLimit(
  key: string,
  maxLimit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();

  const dbRate = getActiveAdminDb();
  if (dbRate) {
    try {
      const docRef = dbRate.collection(RATE_LIMIT_COLLECTION).doc(hashRateLimitKey(key));
      const txResult = await withDevFirestoreTimeout(
        dbRate.runTransaction(async (tx) => {
          const snap = await tx.get(docRef);
          const existing = snap.exists ? (snap.data() as RateLimitRecord) : null;

          if (existing?.lockedUntil && existing.lockedUntil > now) {
            const lockedUntilSeconds = Math.ceil((existing.lockedUntil - now) / 1000);
            return {
              result: {
                success: false,
                remaining: 0,
                resetInSeconds: lockedUntilSeconds,
                isLocked: true,
                lockedUntilSeconds,
              } as RateLimitResult,
              record: existing,
            };
          }

          if (!existing || now - existing.firstRequestTime > windowMs) {
            const expiresAt = now + windowMs;
            const fresh: RateLimitRecord = {
              count: 1,
              firstRequestTime: now,
              expiresAt,
              ttlAt: new Date(expiresAt),
            };
            tx.set(docRef, fresh);
            return {
              result: {
                success: true,
                remaining: maxLimit - 1,
                resetInSeconds: Math.ceil(windowMs / 1000),
              } as RateLimitResult,
              record: fresh,
            };
          }

          const updatedExpiresAt = existing.firstRequestTime + windowMs;
          const updated: RateLimitRecord = {
            count: existing.count + 1,
            firstRequestTime: existing.firstRequestTime,
            expiresAt: updatedExpiresAt,
            ttlAt: new Date(updatedExpiresAt),
          };
          tx.set(docRef, updated, { merge: true });
          const remaining = Math.max(0, maxLimit - updated.count);
          const resetInSeconds = Math.ceil(
            (existing.firstRequestTime + windowMs - now) / 1000
          );

          return {
            result: {
              success: updated.count <= maxLimit,
              remaining,
              resetInSeconds,
            } as RateLimitResult,
            record: updated,
          };
        }),
        "rate-limit.checkRateLimit"
      );

      store.set(key, txResult.record);
      return txResult.result;
    } catch (err) {
      tripDevFirestoreBreaker("rate-limit.checkRateLimit", err);
      // Fallback safely to instance memory rather than silently disabling limits
    }
  }

  return checkRateLimitInMemory(key, maxLimit, windowMs, now);
}

function evaluateLoginRecord(record: RateLimitRecord | undefined, now: number): RateLimitResult {
  if (!record) {
    return {
      success: true,
      remaining: LOGIN_MAX_ATTEMPTS,
      resetInSeconds: Math.ceil(LOGIN_WINDOW_MS / 1000),
    };
  }

  if (record.lockedUntil && record.lockedUntil > now) {
    const lockedUntilSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      success: false,
      remaining: 0,
      resetInSeconds: lockedUntilSeconds,
      isLocked: true,
      lockedUntilSeconds,
    };
  }

  if (now - record.firstRequestTime > LOGIN_WINDOW_MS) {
    return {
      success: true,
      remaining: LOGIN_MAX_ATTEMPTS,
      resetInSeconds: Math.ceil(LOGIN_WINDOW_MS / 1000),
    };
  }

  const remaining = Math.max(0, LOGIN_MAX_ATTEMPTS - record.count);
  const resetInSeconds = Math.ceil((record.firstRequestTime + LOGIN_WINDOW_MS - now) / 1000);

  if (record.count >= LOGIN_MAX_ATTEMPTS) {
    return {
      success: false,
      remaining: 0,
      resetInSeconds,
      isLocked: true,
      lockedUntilSeconds: resetInSeconds,
    };
  }

  return {
    success: true,
    remaining,
    resetInSeconds,
  };
}

/**
 * Read-only check for Admin Login Brute-Force & Lockout Tracker.
 * Max 5 failed attempts per 15 minutes -> 15-minute temporary lockout.
 */
export async function checkLoginRateLimit(
  ip: string,
  email = ""
): Promise<RateLimitResult> {
  const safeEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
  const key = `login:${ip}:${safeEmail}`;
  const emailKey = safeEmail ? `login-email:${safeEmail}` : "";
  const now = Date.now();

  const dbLoginCheck = getActiveAdminDb();
  if (dbLoginCheck) {
    try {
      const checks: Promise<RateLimitResult>[] = [
        (async () => {
          const docRef = dbLoginCheck.collection(RATE_LIMIT_COLLECTION).doc(hashRateLimitKey(key));
          const snap = await withDevFirestoreTimeout(
            docRef.get(),
            "rate-limit.checkLoginRateLimit"
          );
          if (snap.exists) {
            const remote = snap.data() as RateLimitRecord;
            const local = store.get(key);
            const remoteRes = evaluateLoginRecord(remote, now);
            const localRes = evaluateLoginRecord(local, now);
            if (!remoteRes.success) return remoteRes;
            if (!localRes.success) return localRes;
            if (now - remote.firstRequestTime > LOGIN_WINDOW_MS) {
              await docRef.delete().catch(() => {});
              store.delete(key);
            }
            return remoteRes;
          }
          return evaluateLoginRecord(store.get(key), now);
        })(),
      ];

      if (emailKey) {
        checks.push(
          (async () => {
            const docRef = dbLoginCheck.collection(RATE_LIMIT_COLLECTION).doc(hashRateLimitKey(emailKey));
            const snap = await withDevFirestoreTimeout(
              docRef.get(),
              "rate-limit.checkLoginRateLimit.email"
            );
            if (snap.exists) {
              const remote = snap.data() as RateLimitRecord;
              const remoteRes = evaluateEmailLockRecord(remote, now);
              const localRes = evaluateEmailLockRecord(store.get(emailKey), now);
              if (!remoteRes.success) return remoteRes;
              if (!localRes.success) return localRes;
              if (now - remote.firstRequestTime > LOGIN_WINDOW_MS) {
                await docRef.delete().catch(() => {});
                store.delete(emailKey);
              }
              return remoteRes;
            }
            return evaluateEmailLockRecord(store.get(emailKey), now);
          })()
        );
      }

      const results = await Promise.all(checks);
      const denied = results.find((r) => !r.success);
      if (denied) return denied;
      return results[0];
    } catch (err) {
      tripDevFirestoreBreaker("rate-limit.checkLoginRateLimit", err);
      if (isStrictProductionRuntime()) {
        // Fail closed on login brute-force protection when distributed store is unavailable
        return {
          success: false,
          remaining: 0,
          resetInSeconds: 60,
          isLocked: true,
          lockedUntilSeconds: 60,
        };
      }
      // Fallback to local evaluation below in non-production
    }
  } else if (isStrictProductionRuntime()) {
    return {
      success: false,
      remaining: 0,
      resetInSeconds: 60,
      isLocked: true,
      lockedUntilSeconds: 60,
    };
  }

  const localRecord = store.get(key);
  if (localRecord && !localRecord.lockedUntil && now - localRecord.firstRequestTime > LOGIN_WINDOW_MS) {
    store.delete(key);
  }
  const ipRes = evaluateLoginRecord(store.get(key), now);
  if (!ipRes.success) return ipRes;

  if (emailKey) {
    const emailRec = store.get(emailKey);
    if (emailRec && !emailRec.lockedUntil && now - emailRec.firstRequestTime > LOGIN_WINDOW_MS) {
      store.delete(emailKey);
    }
    const emailRes = evaluateEmailLockRecord(store.get(emailKey), now);
    if (!emailRes.success) return emailRes;
  }

  return ipRes;
}

async function incrementBucket(
  bucketKey: string,
  maxAttempts: number,
  now: number
): Promise<void> {
  const dbInc = getActiveAdminDb();
  if (dbInc) {
    try {
      const docRef = dbInc.collection(RATE_LIMIT_COLLECTION).doc(hashRateLimitKey(bucketKey));
      const nextRec = await withDevFirestoreTimeout(
        dbInc.runTransaction(async (tx) => {
          const snap = await tx.get(docRef);
          const existing = snap.exists ? (snap.data() as RateLimitRecord) : null;
          if (!existing || now - existing.firstRequestTime > LOGIN_WINDOW_MS) {
            const expiresAt = now + LOGIN_WINDOW_MS;
            const fresh: RateLimitRecord = {
              count: 1,
              firstRequestTime: now,
              expiresAt,
              ttlAt: new Date(expiresAt),
            };
            tx.set(docRef, fresh);
            return fresh;
          }
          const nextCount = existing.count + 1;
          const lockedUntil = nextCount >= maxAttempts ? now + LOGIN_WINDOW_MS : undefined;
          const expiresAt = Math.max(
            existing.firstRequestTime + LOGIN_WINDOW_MS,
            lockedUntil ?? 0
          );
          const updated: RateLimitRecord = {
            count: nextCount,
            firstRequestTime: existing.firstRequestTime,
            expiresAt,
            ttlAt: new Date(expiresAt),
            ...(lockedUntil ? { lockedUntil } : {}),
          };
          tx.set(docRef, updated, { merge: true });
          return updated;
        }),
        "rate-limit.incrementBucket"
      );
      store.set(bucketKey, nextRec);
      return;
    } catch (err) {
      tripDevFirestoreBreaker("rate-limit.incrementBucket", err);
      // Fall back to local memory mirror if Firestore transiently unavailable
    }
  }

  if (store.size >= MAX_LOCAL_ENTRIES) pruneLocalStore(now);
  const record = store.get(bucketKey);
  if (!record || now - record.firstRequestTime > LOGIN_WINDOW_MS) {
    store.set(bucketKey, { count: 1, firstRequestTime: now, expiresAt: now + LOGIN_WINDOW_MS });
    return;
  }

  record.count += 1;
  record.expiresAt = record.firstRequestTime + LOGIN_WINDOW_MS;
  if (record.count >= maxAttempts) {
    record.lockedUntil = now + LOGIN_WINDOW_MS;
  }
}

export async function recordLoginAttempt(
  ip: string,
  email: string,
  isSuccessful: boolean
): Promise<void> {
  const safeEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
  const key = `login:${ip}:${safeEmail}`;
  const emailKey = safeEmail ? `login-email:${safeEmail}` : "";

  if (isSuccessful) {
    store.delete(key);
    if (emailKey) store.delete(emailKey);
    const dbClear = getActiveAdminDb();
    if (dbClear) {
      await Promise.all([
        withDevFirestoreTimeout(
          dbClear.collection(RATE_LIMIT_COLLECTION).doc(hashRateLimitKey(key)).delete(),
          "rate-limit.clearIp"
        ).catch(() => {}),
        emailKey
          ? withDevFirestoreTimeout(
              dbClear.collection(RATE_LIMIT_COLLECTION).doc(hashRateLimitKey(emailKey)).delete(),
              "rate-limit.clearEmail"
            ).catch(() => {})
          : Promise.resolve(),
      ]);
    }
    return;
  }

  const now = Date.now();
  await incrementBucket(key, LOGIN_MAX_ATTEMPTS, now);
  if (emailKey) {
    await incrementBucket(emailKey, LOGIN_EMAIL_MAX_ATTEMPTS, now);
  }
}

/**
 * Helper to extract client IP from Next.js request headers, prioritizing platform headers.
 */
export function getClientIp(req: Request): string {
  const headers = req.headers;
  if (process.env.VERCEL === "1") {
    const vercelIp = headers.get("x-vercel-forwarded-for");
    if (vercelIp) {
      const parts = vercelIp.split(",").map((s) => s.trim()).filter(Boolean);
      if (parts.length > 0) return parts[parts.length - 1];
    }
  }
  const cfIp = headers.get("cf-connecting-ip");
  if (cfIp) {
    return cfIp.trim();
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  const xForwardedFor = headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const parts = xForwardedFor.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[0];
  }
  return "127.0.0.1";
}
