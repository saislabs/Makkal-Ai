import { adminDb } from "@/lib/firebase/admin";

export async function isCollectionInitialized(key: string): Promise<boolean> {
  if (!adminDb) return false;
  try {
    const doc = await adminDb.collection("_systemMeta").doc("collections").get();
    if (doc.exists) {
      return Boolean(doc.data()?.[key]);
    }
  } catch {
    // Ignore transient meta lookup error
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
