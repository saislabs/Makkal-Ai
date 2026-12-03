# MAKKAL AI – Compatibility-Tested Next.js 16 / React 19 Upgrade Plan

**Purpose:** Resolve the remaining build-time `postcss <= 8.5.22` (`GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`) advisories bundled privately inside `next@15.5.29` without breaking production stability or using unsafe `--force` upgrades.

---

## 1. Accepted Residual Risk Summary (Current Next.js `15.5.29` Baseline)

Until this compatibility upgrade completes on a dedicated feature branch and passes all E2E/visual/emulator checks, MAKKAL AI accepts the 6 remaining upstream npm advisories under controlled runtime mitigations:

1. **`postcss@8.4.31` (private to `next@15.5.29`, 4 advisories / 2 audit paths):**
   - Root CSS compilation (`tailwindcss@3.4.19` + `autoprefixer@10.7.1`) already resolves patched **`postcss@8.5.34`**.
   - `next@15.5.29/node_modules/postcss` executes strictly at CI/build time against repository-controlled static CSS bundles; MAKKAL AI does not accept untrusted user CSS inputs at runtime.
2. **`@grpc/grpc-js@1.9.16` (transitive under client `firebase@13.4.0 -> @firebase/firestore@4.20.0`, 4 audit paths):**
   - All server-side Firestore traffic uses **`firebase-admin@14.5.1`**, which already resolves patched **`@grpc/grpc-js@1.14.7`**.
   - Client bundles load only `firebase/app` and `firebase/app-check` lazily ([app-check-client.ts](file:///c:/Users/surya/OneDrive/Documents/Makkal%20AI/src/lib/firebase/app-check-client.ts)), never invoking client `@firebase/firestore` gRPC transport.

---

## 2. Observed Codebase Upgrade Inventory (Current Versions vs Target)

| Package | Current Verified (`package.json`) | Target Range | Observed Codebase Impact |
|---|---|---|---|
| `next` | `^15.5.29` | `^16.4.6+` (latest `16.x`) | All dynamic route handlers (`[id]`, `[slug]`) and `cookies()` already migrated to async `Promise` APIs; client detail pages use `useParams()` safely |
| `eslint-config-next` & `eslint` | `^15.5.29` / `^8.57.1` | `^16.x` / `^9.x` | **`next lint` is deprecated and removed in Next 16** — migrate `.eslintrc.json` → `eslint.config.mjs` and change `"lint"` script to `"eslint ."` |
| `react` / `react-dom` | `^18.3.1` | `^19.x` | Zero removed React 18 APIs (`useFormState`, `ReactDOM.render`, string refs) detected; review `forwardRef` components cleanly in `src/components/ui/{Button,Card,Input}.tsx` |
| `@types/react` / `@types/react-dom` | `^18.3.12` / `^18.3.1` | `^19.x` | Required for strict `npx tsc --noEmit` compatibility under React 19 (`useRef()` typing rules) |
| `recharts` | `^2.13.3` | Latest `2.15+` or `3.x` | Used in [AdminCharts.tsx](file:///c:/Users/surya/OneDrive/Documents/Makkal%20AI/src/components/admin/AdminCharts.tsx) (`BarChart`, `ResponsiveContainer`); verify `react-is` React 19 peer dependency compatibility |
| `react-hook-form` / `@hookform/resolvers` | `^7.55.0` / `^7.0.10` | Retain or latest `7.x` | Already React 19 compatible (`zod@^4.6.7` in place) |
| `src/middleware.ts` | Edge `middleware()` | Verify Next 16 `proxy.ts` vs `middleware.ts` status | Uses Web Crypto (`crypto.subtle`) — verify runtime support cleanly |
| `firebase` | `^13.4.0` | Monitor upstream `@firebase/firestore` | Upstream release tracking `@grpc/grpc-js >= 1.13.6`; separate from Next 16 bump |

---

## 3. Step-by-Step Compatibility Branch Execution Protocol

Execute strictly on a clean isolated branch (`git checkout -b chore/next16-react19-upgrade`) — **never** run `npm audit fix --force`:

1. **Snapshot Baseline:** Capture current lockfile, test logs, and Chrome CDP screenshot baseline before any edits.
2. **ESLint 9 Migration First (Still on Next 15):**
   - Run `npx @next/codemod@canary next-lint-to-eslint-cli .` to replace deprecated `next lint` with `eslint .` and flat config (`eslint.config.mjs`).
   - Run `npm run lint && npx tsc --noEmit`.
3. **React 19 + Recharts Peer Upgrade:**
   - Install explicit compatible versions (`react@^19 react-dom@^19 @types/react@^19 @types/react-dom@^19`, plus compatible `recharts` override/bump if peer warnings appear).
   - Fix any React 19 TypeScript changes (`useRef<T>(undefined)` initial argument requirement, optional `forwardRef` cleanup in `src/components/ui/*`).
4. **Next.js 16 Upgrade:**
   - Install `next@^16.4.6 eslint-config-next@^16` *(check `next.config.mjs` CSP and Turbopack default behavior)*.
   - Verify whether `src/middleware.ts` emits any deprecation notice for `proxy.ts` or Edge runtime headers and test `makkal_ai_session` HMAC cookie verification end-to-end.
5. **Compatibility Verification Gate (Must Hit 100% Pass Before Merging to Staging):**
   - `npm audit --json` confirms elimination of Next 15 `postcss` build advisories.
   - `npx tsc --noEmit` (`0` errors) and `npm run lint` (`0` errors).
   - `npm test` (`26/26`), `npm run test:security` (`25/25`), and `firebase emulators:exec` (`23/23`).
   - `npx next build` completes cleanly with comparable or smaller client JS bundle budgets.
   - Re-run live `scripts/verify-staging.mjs` + Chrome CDP responsive sweep (`12` routes × `14` widths) verifying Admin Analytics Recharts rendering and zero runtime React hydration warnings.
6. **Staged Rollout:** Deploy Next 16 branch to Staging FIRST → validate live telemetry for 24–48h → promote to Production only after explicit release sign-off.
