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
  initializationError: string | null;
}

const UNAVAILABLE_ADMIN_INSTANCE: FirebaseAdminInstance = {
  app: null,
  auth: null,
  db: null,
  storage: null,
  appCheck: null,
  isAvailable: false,
  initializationError: null,
};

function cleanEnvValue(value?: string): string {
  return typeof value === "string" ? value.trim().replace(/^["']|["']$/g, "") : "";
}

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
      initializationError: null,
    };
  }

  const serviceAccountKey = cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = cleanEnvValue(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, "\n");
  const envProjectId =
    cleanEnvValue(process.env.FIREBASE_PROJECT_ID) ||
    cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) ||
    cleanEnvValue(process.env.GCLOUD_PROJECT) ||
    cleanEnvValue(process.env.GOOGLE_CLOUD_PROJECT);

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
          cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET) ||
          `${projectId}.appspot.com`,
      });

      return {
        app,
        auth: getAuth(app),
        db: configureFirestore(getFirestore(app)),
        storage: getStorage(app),
        appCheck: getAppCheck(app),
        isAvailable: true,
        initializationError: null,
      };
    }

    if (isProductionRuntime()) {
      const message =
        "Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_KEY or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY + FIREBASE_PROJECT_ID.";
      console.error("[Firebase Admin] CRITICAL:", message);
      return {
        ...UNAVAILABLE_ADMIN_INSTANCE,
        initializationError: message,
      };
    }
  } catch (err: any) {
    const message = err?.message || String(err);
    if (isProductionRuntime()) {
      console.error("[Firebase Admin] CRITICAL:", message);
      return {
        ...UNAVAILABLE_ADMIN_INSTANCE,
        initializationError: message,
      };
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
export const adminInitError = adminServices.initializationError;
export { FieldValue };
