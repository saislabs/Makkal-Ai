/**
 * MAKKAL AI - Firebase Admin SDK
 * Server-only initialization using modular Firebase Admin SDK (v13+ / v14+).
 */

import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAppCheck, type AppCheck } from "firebase-admin/app-check";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, FieldValue, type Firestore } from "firebase-admin/firestore";
import { getStorage, type Storage } from "firebase-admin/storage";

const globalForDb = globalThis as unknown as { __firestoreSettingsApplied?: boolean };

function configureFirestore(db: Firestore): Firestore {
  if (!globalForDb.__firestoreSettingsApplied) {
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      // Ignore if already initialized in hot reload / test harness
    }
    globalForDb.__firestoreSettingsApplied = true;
  }
  return db;
}

interface FirebaseAdminInstance {
  app: App | null;
  auth: Auth | null;
  db: Firestore | null;
  storage: Storage | null;
  appCheck: AppCheck | null;
  isAvailable: boolean;
}

const UNAVAILABLE_ADMIN_INSTANCE: FirebaseAdminInstance = {
  app: null,
  auth: null,
  db: null,
  storage: null,
  appCheck: null,
  isAvailable: false,
};

function parseServiceAccountKey(rawKey: string): Record<string, any> {
  try {
    return JSON.parse(rawKey);
  } catch {
    const decoded = Buffer.from(rawKey, "base64").toString("utf8");
    return JSON.parse(decoded);
  }
}

export function isStrictProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  );
}

function isProductionRuntime(): boolean {
  return isStrictProductionRuntime();
}

function initAdmin(): FirebaseAdminInstance {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    const app = existingApps[0]!;
    return {
      app,
      auth: getAuth(app),
      db: configureFirestore(getFirestore(app)),
      storage: getStorage(app),
      appCheck: getAppCheck(app),
      isAvailable: true,
    };
  }

  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    ?.trim()
    .replace(/^["']|["']$/g, "");
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    ?.trim()
    .replace(/^["']|["']$/g, "");
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
    ?.trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n");
  const envProjectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    process.env.GCLOUD_PROJECT?.trim() ||
    process.env.GOOGLE_CLOUD_PROJECT?.trim();

  try {
    let credential: ReturnType<typeof cert> | null = null;
    let parsedServiceAccount: Record<string, any> | null = null;

    if (serviceAccountKey) {
      parsedServiceAccount = parseServiceAccountKey(serviceAccountKey);
      credential = cert(parsedServiceAccount);
    } else if (clientEmail && privateKey) {
      if (!envProjectId) {
        throw new Error(
          "FIREBASE_PROJECT_ID or NEXT_PUBLIC_FIREBASE_PROJECT_ID must be set when using FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY."
        );
      }
      credential = cert({
        projectId: envProjectId,
        clientEmail,
        privateKey,
      });
    }

    const projectId =
      envProjectId ||
      (typeof parsedServiceAccount?.project_id === "string"
        ? parsedServiceAccount.project_id.trim()
        : "");

    if (credential) {
      if (!projectId) {
        throw new Error(
          "Firebase Project ID could not be resolved. Set FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_PROJECT_ID, or include project_id in FIREBASE_SERVICE_ACCOUNT_KEY."
        );
      }

      const app = initializeApp({
        credential,
        projectId,
        storageBucket:
          process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
          `${projectId}.appspot.com`,
      });

      return {
        app,
        auth: getAuth(app),
        db: configureFirestore(getFirestore(app)),
        storage: getStorage(app),
        appCheck: getAppCheck(app),
        isAvailable: true,
      };
    }

    if (isProductionRuntime()) {
      throw new Error(
        "Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_KEY or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY + FIREBASE_PROJECT_ID."
      );
    }
  } catch (err: any) {
    const message = err?.message || String(err);
    if (isProductionRuntime()) {
      throw new Error(`FIREBASE_ADMIN_CONFIGURATION_ERROR: ${message}`);
    }
    console.warn(
      "[Firebase Admin] Initialization warning (using fallback stores):",
      message
    );
  }

  return UNAVAILABLE_ADMIN_INSTANCE;
}

export const adminServices = initAdmin();
export const adminApp = adminServices.app;
export const adminAuth = adminServices.auth;
export const adminDb = adminServices.db;
export const adminStorage = adminServices.storage;
export const adminAppCheck = adminServices.appCheck;
export const isFirebaseConfigured = adminServices.isAvailable;
export { FieldValue };
