import { firebaseConfig, isFirebaseConfigured } from "./config";

let appCheckInstance: any = null;
let initPromise: Promise<any> | null = null;

async function ensureAppCheck() {
  if (typeof window === "undefined") return null;
  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_KEY;
  if (!siteKey || !isFirebaseConfigured()) return null;

  if (appCheckInstance) return appCheckInstance;
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const [{ getApps, initializeApp, getApp }, { initializeAppCheck, ReCaptchaEnterpriseProvider }] =
          await Promise.all([import("firebase/app"), import("firebase/app-check")]);

        const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
        if (process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_DEBUG_TOKEN) {
          (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
            process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_DEBUG_TOKEN;
        }
        appCheckInstance = initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(siteKey),
          isTokenAutoRefreshEnabled: true,
        });
        return appCheckInstance;
      } catch {
        return null;
      }
    })();
  }
  return initPromise;
}

export async function getClientAppCheckHeaders(): Promise<Record<string, string>> {
  const instance = await ensureAppCheck();
  if (!instance) return {};
  try {
    const { getToken } = await import("firebase/app-check");
    const res = await getToken(instance, false);
    return res?.token ? { "X-Firebase-AppCheck": res.token } : {};
  } catch {
    return {};
  }
}
