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

let adminInstance: FirebaseAdminInstance = {
  app: null,
  auth: null,
  db: null,
  storage: null,
  appCheck: null,
  isAvailable: false,
};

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

  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "makkal-ai-12651";

  try {
    let credential: any = null;

    if (serviceAccountKey) {
      try {
        const parsed = JSON.parse(serviceAccountKey);
        credential = cert(parsed);
      } catch {
        const decoded = Buffer.from(serviceAccountKey, "base64").toString("utf8");
        credential = cert(JSON.parse(decoded));
      }
    } else if (clientEmail && privateKey) {
      credential = cert({
        projectId,
        clientEmail,
        privateKey,
      });
    }

    if (credential) {
      const app = initializeApp({
        credential,
        projectId,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`,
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
  } catch (err: any) {
    console.warn("[Firebase Admin] Initialization warning (using fallback stores):", err?.message);
  }

  return {
    app: null,
    auth: null,
    db: null,
    storage: null,
    appCheck: null,
    isAvailable: false,
  };
}

export const adminServices = initAdmin();
export const adminApp = adminServices.app;
export const adminAuth = adminServices.auth;
export const adminDb = adminServices.db;
export const adminStorage = adminServices.storage;
export const adminAppCheck = adminServices.appCheck;
export const isFirebaseConfigured = adminServices.isAvailable;
export { FieldValue };
