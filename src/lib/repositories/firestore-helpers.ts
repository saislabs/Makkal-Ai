import { adminDb, adminInitError, isStrictProductionRuntime } from "@/lib/firebase/admin";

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
  console.warn(`[${context}] Firestore warning, using fallback:`, err);
}

export async function isCollectionInitialized(key: string): Promise<boolean> {
  if (!adminDb) {
    assertFirestoreForProduction(`isCollectionInitialized:${key}`);
    return false;
  }
  try {
    const doc = await adminDb.collection("_systemMeta").doc("collections").get();
    if (doc.exists) {
      return Boolean(doc.data()?.[key]);
    }
  } catch (err) {
    handleFirestoreError(`isCollectionInitialized:${key}`, err);
  }
  return false;
}

export async function markCollectionInitialized(key: string): Promise<void> {
  if (!adminDb) return;
  try {
    await adminDb
      .collection("_systemMeta")
      .doc("collections")
      .set({ [key]: true, updatedAt: new Date().toISOString() }, { merge: true });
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
