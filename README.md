# MAKKAL AI — Tamil Nadu Public Service AI Assistant

> Bilingual (**English & தமிழ்**) civic services guide, verified welfare scheme directory, grounded AI assistant, and governance admin portal built with **Next.js 15**, **TypeScript**, **Tailwind CSS**, **Firebase Admin / Firestore**, and **Google Gemini AI**.

---

## Core Design Principles

- **Zero Fabricated Data:** Never invents missing government information. Official unknown/unconfirmed states (`Not specified in official sources.`, `Not confirmed.`, `Not applicable.`, `Not available.`) are preserved across imports, previews, and exports.
- **Strict Verification Gate:** Newly imported or drafted services (`draft`, `pending_verification`, `verified`, `rejected`, `archived`) never appear as full published guides until verified and published by an authorized administrator. Pending records appear publicly as sanitized **Coming Soon** cards (`/services`) and return HTTP `403 SERVICE_PENDING_VERIFICATION` on `/services/[slug]` until approved.
- **Grounded AI Responses:** Retrieval-Augmented Generation (RAG) grounded strictly in published catalog records (`services`, `schemes`, `knowledgeBase`), with prompt-injection screening and deterministic offline fallback when `GEMINI_API_KEY` is omitted.
- **Defense-in-Depth Security:** Fail-closed production checks, Edge Middleware session enforcement, single-use human verification challenges, distributed Firestore rate limiting, CSRF origin verification, SSRF guards, and Default-Deny Firestore & Storage rules.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `15.5.29` (App Router), React `18.3.1`, TypeScript `5.6.3` |
| Styling & UI | Tailwind CSS `3.4.15`, `lucide-react`, `recharts`, `clsx`, `tailwind-merge` |
| Validation | Zod `4.6.7`, React Hook Form `7.55.0` |
| Database & Auth | Firebase Client SDK (`13.4.0`), Firebase Admin SDK (`13.10.0`), Cloud Firestore, Firebase Storage |
| App Protection | Firebase App Check (`reCAPTCHA Enterprise`, monitor/enforced toggle) |
| AI Engine | `@google/generative-ai` (`0.24.1`) + intent/grounding layer |
| Spreadsheet Engine | `read-excel-file`, `write-excel-file`, `fflate`, pure-TS `.xls` parser (`src/lib/excel/xls-parser.ts`) |

---

## Application Architecture

### Routes Overview
- **Public Citizen Routes (`11` pages):**
  - `/` — Bilingual home & quick service discovery
  - `/services` & `/services/[slug]` — Verified services directory (with sanitized **Coming Soon** cards for `pending_verification`, `403` error gate until published, and multi-step procedure rendering)
  - `/schemes` & `/schemes/[slug]` — Welfare schemes directory & eligibility guides
  - `/assistant` — Bilingual AI Civic Assistant
  - `/about`, `/help`, `/contact`, `/privacy`, `/terms`
- **Admin Governance Portal (`18` pages):**
  - `/admin/login` — Hardened admin login (Email HMAC + `scrypt` password + HMAC-signed SVG challenge + optional TOTP MFA)
  - `/admin`, `/admin/dashboard` — Live governance metrics & Quick Action Bar
  - `/admin/services` — Service management, status filter tabs, row selection, quick Verify / Reject / Publish controls, 26-column `.xlsx`/`.csv` exports
  - `/admin/services/import` — 26-column Excel/CSV upload, validation preview, row editor, and Import Batch History
  - `/admin/schemes`, `/admin/categories`, `/admin/departments`, `/admin/documents`, `/admin/sources`, `/admin/knowledge`, `/admin/knowledge-base`, `/admin/guides`, `/admin/feedback`, `/admin/analytics`, `/admin/audit`, `/admin/audit-logs`, `/admin/settings`
- **API Route Handlers (`45` total):** `29` `/api/admin/*`, `3` `/api/auth/*`, `3` `/api/ai/*`, `10` `/api/public/*`.

---

## 26-Column Excel / CSV Data Pipeline

MAKKAL AI preserves the exact 26-column **Government Services Data Collection Form** schema in `src/lib/excel/schema-26.ts`:

| # | Column Header | Required |
| --- | --- | --- |
| 1 | `Timestamp` | Optional |
| 2 | `Q1. Service ID` | Mandatory (Unique) |
| 3 | `Q2. Service Type` | Mandatory |
| 4 | `Q3. Service Title (English)` | Mandatory |
| 5 | `Q4. சேவையின் பெயர் (தமிழ்)` | Mandatory |
| 6 | `Q5. Description (English)` | Optional |
| 7 | `Q6. சேவையின் விளக்கம் (தமிழ்)` | Optional |
| 8 | `Q7. Category` | Mandatory |
| 9 | `Q8. Department Name` | Mandatory |
| 10 | `Q9. Eligibility Criteria (English)` | Optional |
| 11 | `Q10. தகுதி விவரங்கள் (தமிழ்)` | Optional |
| 12 | `Q11. Required Documents (English)` | Optional |
| 13 | `Q12. தேவையான ஆவணங்கள் (தமிழ்)` | Optional |
| 14 | `Q13. Application Steps (English)` | Optional |
| 15 | `Q14. விண்ணப்பிக்கும் முறை (தமிழ்)` | Optional |
| 16 | `Q15. Application Mode` | Optional |
| 17 | `Q16. Official Application URL` | Optional (`http`/`https` or sentinel) |
| 18 | `Q17. Official Source URL` | Optional (`http`/`https` or sentinel) |
| 19 | `Q18. Application Fee` | Optional |
| 20 | `Q19. Processing Time` | Optional |
| 21 | `Q20. Helpline Number` | Optional |
| 22 | `Q21. District Availability` | Optional |
| 23 | `Q22. Benefits / திட்டத்தின் பயன்கள்` | Optional |
| 24 | `Q23. Age Criteria` | Optional |
| 25 | `Q24. Income Criteria` | Optional |
| 26 | `Q25. Official Government Document / GO / PDF URL` | Optional (`http`/`https` or sentinel) |

### Supported Formats & Workflow
- **Formats:** `.xlsx`, `.xls` (OLE2 BIFF8 with Tamil UTF-16LE `SST` & SpreadsheetML 2003 XML), and UTF-8 BOM `.csv`.
- **Workflow:** `Upload` → `Magic-Byte, Size (5MB), Row (500), Zip-Bomb (25MB) & Macro Checks` → `26-Col Mapping & Validation Preview` → `Import as Draft / Pending Verification` → `Admin Verification & Approval` → `Publish to Firestore` (`services`, `importBatches`, `auditLogs`).
- **Multi-Step Procedure Normalization:** Automatically parses step sequences delimited by newlines, `;`, `→`, `->`, `=>`, `»`, and inline numbering (`src/lib/services/step-utils.ts`).
- **Exports (`/api/admin/export`):** Download All, Filtered, Selected (`ids`), or Verified-Only records in 26-column `.xlsx`, `.csv` (formula-injection protected), or minimized `.json`.

---

## Security Architecture

- **Authentication & Sessions:** Edge Middleware (`src/middleware.ts`) checks HMAC-SHA256 `makkal_ai_session` cookies; distributed token revocation is persisted in Firestore.
- **Anti-Brute-Force Challenge:** Single-use HMAC-signed SVG verification challenge (`src/lib/security/challenge.ts`) with atomic Firestore nonce consumption (`_securityNonces`) + distributed rate limits (`_securityRateLimits`).
- **Credential Protection:** `scrypt` salted password hashing + constant-time HMAC-SHA256 email comparison + optional TOTP MFA (`ADMIN_TOTP_SECRET`).
- **Input, Export & Infra Hardening:**
  - Strict CSRF origin verification (`src/lib/security/csrf.ts`) and SSRF host guards (`src/lib/security/ssrf.ts`).
  - Spreadsheet formula-prefix blocking on import (`=`, `+`, `-`, `@`, `\t`, `\r`) and neutralization on CSV export (`src/lib/security/sanitize.ts`).
  - CSP, `X-Frame-Options: DENY`, `HSTS`, `X-Content-Type-Options: nosniff` configured in `next.config.mjs`.
  - Default-Deny `firestore.rules` and `storage.rules` (blocking direct public access to unverified drafts, `_security*` collections, and `admin_imports`).

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` (or `.env.staging.example` for isolated staging) to `.env.local` and populate your credentials:

```bash
cp .env.example .env.local
```

Key variable groups:
- **Firebase Client (`NEXT_PUBLIC_FIREBASE_*`):** `API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`, optional `NEXT_PUBLIC_FIREBASE_APP_CHECK_KEY`
- **Firebase Admin (Server-Only):** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (or `FIREBASE_SERVICE_ACCOUNT_KEY`)
- **Security Secrets (32+ chars):** `SESSION_SECRET`, `CHALLENGE_SECRET`
- **Admin Credentials:** `ADMIN_AUTH_EMAIL_HMAC`, `ADMIN_AUTH_PASSWORD_HASH`, optional `ADMIN_TOTP_SECRET`, `APP_CHECK_ENFORCED`
- **AI Engine:** `GEMINI_API_KEY` (optional; deterministic grounded RAG fallback works without it)

### 3. Manage / Verify Admin Credentials
Ensure `.env.local` has no duplicate keys, then use the credential helper utility:

```bash
# Verify email + password against .env.local
npx tsx scripts/admin-credentials.mjs verify "admin@example.com" "YourPassword"

# Generate/rotate hashes safely into .env.local
npx tsx scripts/admin-credentials.mjs set "admin@example.com" "NewStrongPass@2026"
```

### 4. Start Development Server
```bash
npm run dev
```

---

## Scripts & Verification

```bash
# TypeScript & Linting
npx tsc --noEmit
npm run lint

# Automated Test Suites
npm test                                    # Backend & RAG suite (31 checks)
npm run test:security                       # Core & Phase 3 security suites (26 checks)
npx tsx scripts/test-excel-26col.mjs        # 26-column Excel/CSV, multi-step & Coming Soon gate (11 checks)
npm run test:rules                          # Firestore & Storage rules verification

# Staging Guardrails & Production Build
npm run guard:staging                       # Ensures non-production STAGING_FIREBASE_PROJECT_ID
npm run verify:staging
npm run build
```

---

## Deployment Notes

- **Vercel Node Runtime:** Pin `firebase-admin` to `^13.10.0` (uses CommonJS-compatible `jwks-rsa@3.x` / `jose@4.x`) to avoid `ERR_REQUIRE_ESM` on Vercel `nodejs26.x`.
- **Environment Sync:** Keep `SESSION_SECRET`, `CHALLENGE_SECRET`, `ADMIN_AUTH_EMAIL_HMAC`, and `ADMIN_AUTH_PASSWORD_HASH` synchronized in Vercel (`Production` / `Preview`) and redeploy after updating secrets.
- **Additional Docs:** See `docs/BACKUP_AND_RECOVERY.md`, `docs/FIREBASE_SECURITY_AND_APP_CHECK.md`, `docs/STAGING_DEPLOYMENT_RUNBOOK.md`, and `docs/NEXTJS_16_UPGRADE_PLAN.md`.
