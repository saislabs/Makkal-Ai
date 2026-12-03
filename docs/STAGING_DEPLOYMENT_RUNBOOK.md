# MAKKAL AI – Phase 4 Isolated Staging Deployment & Validation Runbook

> **CRITICAL SAFETY BOUNDARY:**  
> Never execute these commands against the production Firebase project (`makkal-ai-12651`) or production Vercel project. Every CLI step MUST target a **separate staging project (`<STAGING_FIREBASE_PROJECT_ID>`)** and a **separate staging Vercel project (`makkal-ai-staging`)**.

---

## 1. Prerequisites & Tool Authentication (Operator Interactive Step)

Because this environment does not hold active OAuth credentials for cloud provisioning (`firebase` session expired, `vercel` & `gcloud` CLIs not installed), complete once in a secure local operator terminal:

```powershell
# 1. Re-authenticate Firebase CLI (do NOT commit any credentials)
npx firebase login --reauth

# 2. Install & log in to Vercel CLI
npm i -g vercel
vercel login

# 3. Authenticate Google Cloud CLI (for Firestore TTL policy activation)
gcloud auth login
```

*(Note: Creating a separate Firebase project with Cloud Storage and reCAPTCHA Enterprise requires verifying GCP/Firebase billing/quota terms for any paid-tier services before creation.)*

---

## 2. Create & Isolate the Separate Staging Firebase Project

1. Create a distinct Firebase project (e.g., `makkal-ai-staging-<id>`), completely separate from `makkal-ai-12651`.
2. In Firebase Console for `<STAGING_FIREBASE_PROJECT_ID>`:
   - Enable **Cloud Firestore** (`(default)` database).
   - Enable **Firebase Authentication** (Email/Password provider if officer UID testing is enabled).
   - Enable **Cloud Storage** (default bucket `<STAGING_FIREBASE_PROJECT_ID>.firebasestorage.app`).
   - Register a **Web App** to obtain Staging `NEXT_PUBLIC_FIREBASE_*` config values.
   - Generate a **Staging-only** Service Account key inside IAM / Service Accounts cleanly inside your secret manager (never save JSON into the git repo).
3. Link a **git-ignored** staging alias locally (`firebase use --add` → alias `staging` ONLY) and ALWAYS run the staging target guardrail before pushing rules:

```bash
# 1. Verify isolated non-production target (aborts if makkal-ai-12651 or production URL detected)
$env:STAGING_FIREBASE_PROJECT_ID="<STAGING_FIREBASE_PROJECT_ID>"
$env:STAGING_BASE_URL="https://<STAGING_VERCEL_DOMAIN>"
npm run guard:staging

# 2. Deploy Firestore rules, indexes, and Storage rules strictly to STAGING
npx firebase deploy --only firestore:rules,firestore:indexes,storage --project <STAGING_FIREBASE_PROJECT_ID>
```

---

## 3. Enable & Verify Staging Firestore TTL Policies (Before Production!)

Run ONLY against `<STAGING_FIREBASE_PROJECT_ID>`:

```bash
gcloud firestore fields ttls update ttlAt --collection-group=_securityRateLimits --enable-ttl --project=<STAGING_FIREBASE_PROJECT_ID>
gcloud firestore fields ttls update ttlAt --collection-group=_securityNonces --enable-ttl --project=<STAGING_FIREBASE_PROJECT_ID>
gcloud firestore fields ttls update ttlAt --collection-group=_securityRevokedTokens --enable-ttl --project=<STAGING_FIREBASE_PROJECT_ID>

# Verify TTL policy provisioning state (ACTIVE or CREATING)
gcloud firestore fields ttls list --project=<STAGING_FIREBASE_PROJECT_ID>
```

---

## 4. Configure Separate Staging Vercel Project & Environment Variables

1. Create a **separate Vercel project** (e.g. `makkal-ai-staging`) via `vercel link` (never link to production Vercel project).
2. Populate all variables from `.env.staging.example` inside the **Staging** Vercel dashboard (never print values in terminal logs or chat):
   - **Mandatory initial safeguards:**
     - `APP_CHECK_ENFORCED=false` *(Monitor Mode initially!)*
     - `GEMINI_API_KEY=` *(Leave empty initially to validate deterministic verified catalog fallback; configure dedicated staging key later only when ready to test live Gemini)*
     - `NEXT_PUBLIC_FIREBASE_APP_CHECK_KEY=<STAGING_RECAPTCHA_ENTERPRISE_SITE_KEY>` *(register staging domain in GCP reCAPTCHA Enterprise + Firebase App Check)*
     - Unique 64-char hex `SESSION_SECRET`, `CHALLENGE_SECRET`, and staging officer hashes.
3. Deploy strictly to Staging:

```bash
# Deploy standalone staging project (verify project name carefully before running)
vercel deploy --target preview
```

---

## 5. Run Live Staging Validation Suite & Check App Check Telemetry

Execute the read-only + staging-safe verification runner against the deployed Staging URL (and optionally with dedicated staging QA credentials via env vars so login, RBAC, CRUD, and Storage upload routes execute end-to-end):

```powershell
$env:STAGING_BASE_URL="https://<STAGING_VERCEL_DOMAIN>"
# Optional for full authenticated CRUD/Upload validation on staging only:
# $env:STAGING_ADMIN_EMAIL="<staging-qa-officer-email>"
# $env:STAGING_ADMIN_PASSWORD="<staging-qa-officer-password>"
npx tsx scripts/verify-staging.mjs
```

### App Check Verification Checklist (Required Before `APP_CHECK_ENFORCED=true`)
1. Open Staging `/admin/login`, `/assistant`, and `/services/income-certificate` in Chrome DevTools → Network tab.
2. Confirm requests to `/api/auth/login`, `/api/ai/chat`, and `/api/public/feedback` carry a non-empty `X-Firebase-AppCheck` header from `ReCaptchaEnterpriseProvider`.
3. Confirm a forged `X-Firebase-AppCheck` header still returns `HTTP 401` even while `APP_CHECK_ENFORCED=false`.
4. Inspect **Staging Firebase Console → App Check → Metrics**: verify verified-request ratio exceeds **99%** across desktop and mobile sessions over 24–48h before considering strict enforcement (`APP_CHECK_ENFORCED=true`).

---

## 6. Instant Staging & App Check Rollback Procedures

1. **Rollback Strict App Check Immediately (Zero Redeploy Delay Target):**
   - Set `APP_CHECK_ENFORCED=false` in Staging Vercel Env Vars and trigger an instant rollback/redeploy via `vercel rollback` or dashboard Promote previous deployment.
2. **Rollback Code Deployment:**
   - `vercel rollback <PREVIOUS_STAGING_DEPLOYMENT_URL>`
3. **Rollback Security Rules (Staging):**
   - Check out prior clean commit of `firestore.rules` / `storage.rules` and run `npx firebase deploy --only firestore:rules,storage --project <STAGING_FIREBASE_PROJECT_ID>`.
