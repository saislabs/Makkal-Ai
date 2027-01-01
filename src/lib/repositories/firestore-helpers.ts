import type { Firestore } from "firebase-admin/firestore";
import { adminDb, adminInitError, isStrictProductionRuntime } from "@/lib/firebase/admin";

const DEV_BREAKER_TTL_MS = 24 * 60 * 60_000;
const DEFAULT_DEV_TIMEOUT_MS = 500;

interface DevBreakerState {
  trippedAt: number;
  context: string;
  reason: string;
}

const globalForBreaker = globalThis as unknown as {
  __makkalDevFirestoreBreaker?: DevBreakerState;
  __makkalMetaCollectionsCache?: { data: Record<string, unknown>; expiresAt: number };
};

export function isDevFirestoreBypassed(): boolean {
  if (isStrictProductionRuntime()) return false;
  const state = globalForBreaker.__makkalDevFirestoreBreaker;
  if (!state) return false;
  if (Date.now() - state.trippedAt > DEV_BREAKER_TTL_MS) {
    globalForBreaker.__makkalDevFirestoreBreaker = undefined;
    return false;
  }
  return true;
}

export function getActiveAdminDb(): Firestore | null {
  if (!adminDb) return null;
  if (isDevFirestoreBypassed()) return null;
  return adminDb;
}

function shouldTripDevBreaker(err: unknown): boolean {
  const code = (err as { code?: unknown })?.code;
  if (code === 16 || code === 7 || code === 14 || code === 4) return true;
  const msg = (err instanceof Error ? err.message : String(err)).toUpperCase();
  return (
    msg.includes("UNAUTHENTICATED") ||
    msg.includes("INVALID AUTHENTICATION CREDENTIALS") ||
    msg.includes("PERMISSION_DENIED") ||
    msg.includes("DEADLINE_EXCEEDED") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("FIRESTORE_DEV_TIMEOUT") ||
    msg.includes("COULD NOT LOAD THE DEFAULT CREDENTIALS") ||
    msg.includes("DECODER") ||
    msg.includes("ERR_OSSL")
  );
}

export function tripDevFirestoreBreaker(context: string, err: unknown): void {
  if (isStrictProductionRuntime()) return;
  if (!shouldTripDevBreaker(err)) return;
  const reason = err instanceof Error ? err.message : String(err);
  const existing = globalForBreaker.__makkalDevFirestoreBreaker;
  if (!existing || Date.now() - existing.trippedAt > DEV_BREAKER_TTL_MS) {
    console.warn(
      `[Firestore Dev Circuit-Breaker] Bypassing unavailable Firestore at ${context} for 5m (${reason.slice(0, 120)})`
    );
  }
  globalForBreaker.__makkalDevFirestoreBreaker = {
    trippedAt: Date.now(),
    context,
    reason,
  };
}

export async function withDevFirestoreTimeout<T>(
  operation: Promise<T>,
  context: string,
  timeoutMs = DEFAULT_DEV_TIMEOUT_MS
): Promise<T> {
  if (isStrictProductionRuntime()) {
    return operation;
  }
  // Suppress late unhandled rejections if gRPC fails after fast dev timeout
  operation.catch(() => {});

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error(
            `FIRESTORE_DEV_TIMEOUT after ${timeoutMs}ms (${context})`
          );
          tripDevFirestoreBreaker(context, timeoutErr);
          reject(timeoutErr);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function assertFirestoreForProduction(context: string): void {
  if (!adminDb && isStrictProductionRuntime()) {
    throw new Error(
      `FIRESTORE_UNAVAILABLE (${context}): ${
        adminInitError || "Firestore Admin SDK is required in production."
      }`
    );
  }
}

export function handleFirestoreError(context: string, err: unknown): void {
  if (isStrictProductionRuntime()) {
    throw new Error(
      `FIRESTORE_OPERATION_FAILED (${context}): ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
  const alreadyTripped = Boolean(globalForBreaker.__makkalDevFirestoreBreaker);
  tripDevFirestoreBreaker(context, err);
  if (!alreadyTripped) {
    console.warn(`[${context}] Firestore warning, using fallback:`, err);
  }
}

export async function isCollectionInitialized(key: string): Promise<boolean> {
  const cached = globalForBreaker.__makkalMetaCollectionsCache;
  if (cached && cached.expiresAt > Date.now()) {
    return Boolean(cached.data?.[key]);
  }
  const db = getActiveAdminDb();
  if (!db) {
    assertFirestoreForProduction(`isCollectionInitialized:${key}`);
    return false;
  }
  try {
    const doc = await withDevFirestoreTimeout(
      db.collection("_systemMeta").doc("collections").get(),
      `isCollectionInitialized:${key}`
    );
    if (doc.exists) {
      const data = doc.data() || {};
      globalForBreaker.__makkalMetaCollectionsCache = {
        data,
        expiresAt: Date.now() + 60_000,
      };
      return Boolean(data[key]);
    }
  } catch (err) {
    handleFirestoreError(`isCollectionInitialized:${key}`, err);
  }
  return false;
}

export async function markCollectionInitialized(key: string): Promise<void> {
  if (globalForBreaker.__makkalMetaCollectionsCache) {
    globalForBreaker.__makkalMetaCollectionsCache.data[key] = true;
  }
  const db = getActiveAdminDb();
  if (!db) return;
  try {
    await withDevFirestoreTimeout(
      db
        .collection("_systemMeta")
        .doc("collections")
        .set({ [key]: true, updatedAt: new Date().toISOString() }, { merge: true }),
      `markCollectionInitialized:${key}`
    );
  } catch {
    // Best-effort tracking
  }
}

export function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const cleaned: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      cleaned[key] = val;
    }
  }
  return cleaned as T;
}
