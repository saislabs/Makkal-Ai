# MAKKAL AI – Firebase Security Rules, Distributed Security Controls & App Check Production Rollout Guide

## 1. Firestore & Storage Security Rules Architecture

### Firestore (`firestore.rules`)
- **Default-Deny Base:** `match /{document=**} { allow read, write: if false; }`
- **Active Officer Gate (`isAdmin()`):** Verifies `request.auth != null`, `adminUsers/{uid}` exists, and `isActive == true`.
- **Role Segregation:**
  - `EDITOR`: May create/update `services` and `schemes` ONLY when `request.resource.data.status in ["draft", "pending_verification"]`. Cannot self-verify or publish.
  - `isVerifyingOfficer()` (`ADMIN` or `SUPER_ADMIN`): Allowed to transition `services`/`schemes` statuses (`verified` / `published` / `rejected`).
  - `SUPER_ADMIN`: Required for deleting `services`, `schemes`, `aiFeedback`, managing `adminUsers/{uid}`, writing `systemSettings`, and reading `auditLogs`.
- **Internal Server-Only Collections (Client Read/Write = `false`):**
  - `auditLogs` (append-only server Admin SDK; Super Admin read-only)
  - `aiConversations` & `aiConversations/{convId}/messages` (zero-retention disabled for direct client access)
  - `feedback` & `aiFeedback` (`allow create: if false;` — client submissions must traverse rate-limited, CSRF-protected, PII-scrubbing API routes)
  - `_securityRateLimits`, `_securityNonces`, `_securityRevokedTokens` (distributed server security collections managed exclusively by Admin SDK transactions)

### Cloud Storage (`storage.rules`)
- **Default-Deny Base:** `match /{allPaths=**} { allow read, write: if false; }`
- **`/documents/{fileName}`:** Public read; Admin write <= 5 MB restricted to `application/pdf`, `image/jpeg`, `image/png`, `image/webp`.
- **`/images/{fileName}`:** Public read; Admin write <= 2 MB restricted to `image/jpeg`, `image/png`, `image/webp`; explicitly blocks `image/svg+xml` to prevent stored SVG XSS.
- **`/admin_imports/{fileName}`:** Strictly `allow read, write: if false;` (Admin SDK server-only audit/import archive).

### Recommended Firestore TTL Policies (Enable Once in Firebase Console / CLI)
Every distributed security document writes BOTH numeric `expiresAt` *(epoch ms — checked synchronously on every request so background TTL deletion lag of up to 24-72 hours NEVER weakens authorization, nonce burn, or lockout)* AND native Firestore `Timestamp` field `ttlAt` *(required by Cloud Firestore TTL)*.

Enable Firestore Time-to-Live (TTL) on `ttlAt` for automatic background pruning:
1. `_securityRateLimits` -> `ttlAt`
2. `_securityNonces` -> `ttlAt`
3. `_securityRevokedTokens` -> `ttlAt`

```bash
gcloud firestore fields ttls update ttlAt --collection-group=_securityRateLimits --enable-ttl --project=makkal-ai-12651
gcloud firestore fields ttls update ttlAt --collection-group=_securityNonces --enable-ttl --project=makkal-ai-12651
gcloud firestore fields ttls update ttlAt --collection-group=_securityRevokedTokens --enable-ttl --project=makkal-ai-12651
```

---

## 2. Firebase App Check – Staged Production Rollout

> **Important:** Never enable strict App Check enforcement before validating legitimate client traffic and configuring the browser site key.

### Stage 1: Provision & Configure (Monitor Mode)
1. In **Firebase Console -> App Check -> Apps**, register your Web App with **reCAPTCHA Enterprise** (recommended) or reCAPTCHA v3.
2. Copy the public site key into Vercel / environment config:
   - `NEXT_PUBLIC_FIREBASE_APP_CHECK_KEY=<reCAPTCHA-Enterprise-Site-Key>`
   - Keep `APP_CHECK_ENFORCED=false` initially.
3. Ensure `next.config.mjs` Content-Security-Policy permits `https://www.google.com/recaptcha/` and `https://www.gstatic.com/recaptcha/` under `script-src` and `frame-src`.
4. Deploy the application. `src/lib/firebase/app-check-client.ts` (lazily imported on demand by client forms/chat) initializes `ReCaptchaEnterpriseProvider` automatically and attaches the `X-Firebase-AppCheck` header on sensitive requests (`/api/ai/chat`, `/api/ai/feedback`, `/api/public/feedback`, `/api/auth/login`).

### Stage 2: Observe & Verify Legitimate Traffic
1. Monitor server logs / Vercel metrics and **Firebase Console -> App Check -> Metrics** across desktop, mobile Chrome/Safari, and Tamil/English sessions.
2. Verify in browser DevTools that `/api/auth/login`, `/api/ai/chat`, and `/api/public/feedback` send non-empty `X-Firebase-AppCheck` headers and forged/tampered tokens receive `401 Unauthorized` (`APP_CHECK_INVALID`).
3. In monitor mode (`APP_CHECK_ENFORCED=false`), `verifyAppCheckRequest` still cryptographically rejects any spoofed/invalid `X-Firebase-AppCheck` tokens (`401`), while allowing requests without a header if reCAPTCHA scripts are blocked by strict privacy extensions during staged testing.

### Stage 3: Strict Enforcement
1. Once verified requests exceed target threshold (>99% verified browser sessions), set in Vercel production env:
   - `APP_CHECK_ENFORCED=true`
2. Enable **App Check Enforcement** for **Cloud Firestore** and **Cloud Storage** inside Firebase Console if direct client SDK reads are added later (currently all reads/writes traverse Next.js Route Handlers via Firebase Admin SDK).
3. Ensure `SESSION_SECRET` (>= 32 random chars), `CHALLENGE_SECRET` (>= 32 random chars), `FIREBASE_SERVICE_ACCOUNT_KEY` (or `FIREBASE_PRIVATE_KEY` + `FIREBASE_CLIENT_EMAIL`), and `GEMINI_API_KEY` are populated in Vercel / hosting secrets before production cutover.

### Emergency Rollback Procedure (Zero-Downtime)
If legitimate users experience false rejections (e.g., corporate proxy blocking reCAPTCHA Enterprise, site-key mismatch, or quota outage):
1. Set `APP_CHECK_ENFORCED=false` in Vercel Environment Variables (Production) and trigger an instant env redeploy (or toggle off unverified enforcement in Firebase Console -> App Check if enabled on client APIs). Note: forged/malformed tokens are still rejected if sent, while tokenless fallback resumes immediately without disabling HMAC CAPTCHA, CSRF, or Firestore rate limiting.
2. If the browser reCAPTCHA Enterprise key itself is revoked or broken, remove/rotate `NEXT_PUBLIC_FIREBASE_APP_CHECK_KEY` and clear cached Vercel Edge/static assets so clients stop attaching broken tokens before re-enabling `APP_CHECK_ENFORCED=true`.

---

## 3. Running Firebase Emulator Rules Tests

```bash
# Requires Java 11+ (Temurin/OpenJDK) installed on PATH / JAVA_HOME
# Set NO_PROXY=127.0.0.1,localhost if an HTTP proxy env var is active
firebase emulators:exec --project makkal-ai-12651 --only firestore,storage,auth "npx tsx scripts/test-firebase-rules.mjs"
```
