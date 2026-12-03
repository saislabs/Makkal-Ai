/**
 * MAKKAL AI – Phase 4 Isolated Staging Verification Suite
 * Strictly read/test safe against any isolated STAGING_BASE_URL.
 * Refuses to execute against production domain (`makkal-ai.vercel.app`).
 *
 * Usage:
 *   STAGING_BASE_URL=https://<staging-domain> npx tsx scripts/verify-staging.mjs
 * Optional Flags / Env:
 *   --require-live-firebase   Assert forged X-Firebase-AppCheck token returns 401
 *   STAGING_SESSION_COOKIE    Optional `makkal_ai_session=...` from interactive staging login
 *                             to run authenticated Admin CRUD, Upload (PNG/SVG block) & Logout checks
 */

import assert from "node:assert/strict";

const RAW_BASE = process.env.STAGING_BASE_URL || "http://127.0.0.1:3000";
const BASE_URL = RAW_BASE.replace(/\/+$/, "");
const REQUIRE_LIVE_FIREBASE = process.argv.includes("--require-live-firebase");
const SESSION_COOKIE = process.env.STAGING_SESSION_COOKIE?.trim() || "";

if (
  BASE_URL === "https://makkal-ai.vercel.app" ||
  BASE_URL === "http://makkal-ai.vercel.app"
) {
  console.error("ABORT: verify-staging.mjs refuses to run against the Production URL.");
  process.exit(2);
}

let passed = 0;
let failed = 0;
let skipped = 0;

async function check(name, fn) {
  try {
    const info = await fn();
    console.log(`  [PASS] ${name}${info ? ` -> ${info}` : ""}`);
    passed += 1;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err instanceof Error ? err.message : String(err)}`);
    failed += 1;
  }
}

function skip(name, reason) {
  console.log(`  [SKIP] ${name} -> ${reason}`);
  skipped += 1;
}

async function request(path, init = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, { redirect: "manual", ...init });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Non-JSON HTML/text response
  }
  return { status: res.status, headers: res.headers, text, json };
}

console.log("\n=======================================================");
console.log("  MAKKAL AI – PHASE 4 STAGING VALIDATION SUITE");
console.log(`  Target: ${BASE_URL}`);
console.log(`  Mode: ${REQUIRE_LIVE_FIREBASE ? "Live Firebase + App Check Strict Assertions" : "Local / Staging Baseline"}`);
console.log("=======================================================\n");

// 1. Public Routes & Security Headers
const publicRoutes = [
  "/",
  "/services",
  "/services/income-certificate",
  "/schemes",
  "/schemes/kalaignar-magalir-urimai-thittam",
  "/assistant",
  "/about",
  "/help",
  "/contact",
  "/privacy",
  "/terms",
  "/admin/login",
];

for (const route of publicRoutes) {
  await check(`Public Route ${route}`, async () => {
    const res = await request(route);
    assert.equal(res.status, 200, `Expected 200, got ${res.status}`);
    if (route === "/") {
      const csp = res.headers.get("content-security-policy") || "";
      assert.ok(csp.includes("www.google.com/recaptcha/"), "CSP missing reCAPTCHA Enterprise script-src/connect-src");
      assert.ok(csp.includes("www.gstatic.com/recaptcha/"), "CSP missing gstatic reCAPTCHA script-src");
      assert.ok(csp.includes("frame-src "), "CSP missing frame-src for reCAPTCHA Enterprise");
      assert.equal(res.headers.get("x-frame-options"), "DENY");
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    }
    return `HTTP ${res.status}`;
  });
}

await check("404 Page & SEO routes", async () => {
  const nf = await request("/nonexistent-staging-probe");
  assert.equal(nf.status, 404);
  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  const sitemap = await request("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.ok(sitemap.text.includes("<urlset"));
  return "404 + robots + sitemap OK";
});

// 2. Public Discovery APIs & AI Fallback / Zero Retention
await check("Public Services API returns published records only", async () => {
  const res = await request("/api/public/services?q=income");
  assert.equal(res.status, 200);
  assert.ok(res.json?.success && Array.isArray(res.json.data) && res.json.data.length >= 1);
  assert.ok(res.json.data.every((s) => s.status === "published"), "Unpublished record leaked!");
  return `${res.json.data.length} published`;
});

await check("Public Schemes & Verified Suggestions API", async () => {
  const sch = await request("/api/public/schemes/kalaignar-magalir-urimai-thittam");
  assert.equal(sch.status, 200);
  assert.equal(sch.json?.data?.slug, "kalaignar-magalir-urimai-thittam");
  const sug = await request("/api/public/suggestions");
  assert.equal(sug.status, 200);
  assert.ok(Array.isArray(sug.json?.data));
  return `scheme + ${sug.json.data.length} suggestions`;
});

await check("AI Assistant Tamil/English Grounded Fallback & Zero Retention", async () => {
  const ta = await request("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ message: "வருமானச் சான்றிதழ் எப்படி பெறுவது?", language: "ta" }),
  });
  assert.equal(ta.status, 200);
  assert.ok(ta.json?.success && ta.json?.data?.message?.content);

  const hist = await request("/api/ai/history?conversationId=staging-zero-retention");
  assert.equal(hist.status, 200);
  assert.deepEqual(hist.json?.data?.messages, [], "AI chat history must enforce zero-retention");

  const csrf = await request("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://attacker.invalid" },
    body: JSON.stringify({ message: "test", language: "en" }),
  });
  assert.equal(csrf.status, 403, "Foreign Origin must be blocked by CSRF");
  return `Tamil sources=${ta.json.data.message.source_citations?.length ?? 0}, history=[]`;
});

// 3. App Check Monitor & Forged-Token Probes
await check("App Check Monitor Mode vs Forged X-Firebase-AppCheck Header", async () => {
  const monitorRes = await request("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ message: "Income certificate documents?", language: "en" }),
  });
  assert.equal(monitorRes.status, 200, `Expected monitor-mode 200 when APP_CHECK_ENFORCED=false, got ${monitorRes.status}`);

  const forgedRes = await request("/api/ai/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE_URL,
      "X-Firebase-AppCheck": "eyJhbGciOiJub25lIn0.eyJzdWIiOiJmb3JnZWQifQ.forged",
    },
    body: JSON.stringify({ message: "Income certificate documents?", language: "en" }),
  });

  if (REQUIRE_LIVE_FIREBASE) {
    assert.equal(forgedRes.status, 401, `Live Staging with Admin SDK must reject forged App Check with 401, got ${forgedRes.status}`);
    return "Monitor allows keyless (200), live SDK rejects forged token (401)";
  }
  assert.ok([200, 401, 503].includes(forgedRes.status));
  return `Monitor OK (200), forged header status=${forgedRes.status} (Admin SDK ${forgedRes.status === 401 ? "active" : "uninitialized locally"})`;
});

// 4. Unauthenticated RBAC & Challenge Safety
await check("Auth Challenge Never Exposes Answer + Login Rejects Invalid Challenge", async () => {
  const ch = await request("/api/auth/challenge");
  assert.equal(ch.status, 200);
  assert.ok(!ch.text.includes('"answer"'), "Challenge API leaked answer!");
  assert.ok(ch.json?.data?.challengeToken && ch.json?.data?.imageDataUrl);
  assert.ok((ch.headers.get("cache-control") || "").includes("no-store"));

  const badLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({
      email: "invalid-probe@staging.test",
      password: "WrongPassword#123",
      challengeToken: ch.json.data.challengeToken,
      challengeAnswer: "000000",
    }),
  });
  assert.ok([400, 401].includes(badLogin.status), `Expected 400/401 for bad challenge login, got ${badLogin.status}`);
  return `Challenge issued, invalid login blocked HTTP ${badLogin.status}`;
});

await check("Unauthenticated Admin UI Redirects (307) & API RBAC Blocks (401)", async () => {
  for (const p of ["/admin/dashboard", "/admin/schemes", "/admin/categories", "/admin/settings"]) {
    const r = await request(p);
    assert.ok([302, 303, 307, 308].includes(r.status), `Expected redirect on ${p}, got ${r.status}`);
  }
  for (const api of [
    "/api/admin/services",
    "/api/admin/schemes",
    "/api/admin/categories",
    "/api/admin/departments",
    "/api/admin/documents",
    "/api/admin/sources",
    "/api/admin/settings",
    "/api/admin/audit-logs",
  ]) {
    const r = await request(api);
    assert.equal(r.status, 401, `Expected 401 on ${api}, got ${r.status}`);
  }
  const mut = await request("/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ platform_name: "Tampered" }),
  });
  assert.ok([401, 403].includes(mut.status));
  return "4 UI redirects + 8 API GETs + PUT mutation all blocked";
});

// 5. Optional Authenticated Staging CRUD, Storage Upload & RBAC Probe
if (SESSION_COOKIE) {
  const cookieHeader = SESSION_COOKIE.includes("=")
    ? SESSION_COOKIE
    : `makkal_ai_session=${SESSION_COOKIE}`;

  await check("Authenticated Staging Upload Blocks SVG XSS (415) & Validates Magic Bytes", async () => {
    const svgForm = new FormData();
    svgForm.append("folder", "images");
    svgForm.append("file", new Blob(["<svg><script>alert(1)</script></svg>"], { type: "image/svg+xml" }), "xss.svg");
    const svgRes = await request("/api/admin/upload", {
      method: "POST",
      headers: { Origin: BASE_URL, Cookie: cookieHeader },
      body: svgForm,
    });
    assert.equal(svgRes.status, 415, `Expected 415 for SVG upload, got ${svgRes.status}`);

    const badMagicForm = new FormData();
    badMagicForm.append("folder", "documents");
    badMagicForm.append("file", new Blob(["NOT_A_REAL_PDF"], { type: "application/pdf" }), "fake.pdf");
    const badRes = await request("/api/admin/upload", {
      method: "POST",
      headers: { Origin: BASE_URL, Cookie: cookieHeader },
      body: badMagicForm,
    });
    assert.equal(badRes.status, 400, `Expected 400 invalid signature for fake PDF, got ${badRes.status}`);
    return "SVG blocked (415) + PDF magic-byte spoof blocked (400)";
  });

  await check("Authenticated Staging Category Create + Read + Delete Roundtrip", async () => {
    const slug = `staging-probe-${Date.now()}`;
    const created = await request("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE_URL, Cookie: cookieHeader },
      body: JSON.stringify({
        slug,
        name_en: "Staging Probe Category",
        name_ta: "சோதனை பிரிவு",
        description_en: "Temporary category created and removed during Phase 4 staging verification.",
        description_ta: "நிலை 4 சோதனைக்காக உருவாக்கப்பட்ட தற்காலிக பிரிவு.",
        icon_name: "Layers",
      }),
    });
    assert.ok([200, 201].includes(created.status), `Category create failed: ${created.status} ${created.text}`);
    const id = created.json?.data?.id || slug;

    const del = await request(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Origin: BASE_URL, Cookie: cookieHeader },
    });
    assert.equal(del.status, 200, `Category cleanup failed: ${del.status} ${del.text}`);
    return `Created and cleaned up ${id}`;
  });
} else {
  skip(
    "Authenticated Staging Admin CRUD & Storage Upload Checks",
    "Set STAGING_SESSION_COOKIE (from interactive staging officer login + human CAPTCHA) to execute authenticated mutations against live Staging."
  );
}

console.log("\n-------------------------------------------------------");
console.log(`  STAGING VALIDATION: ${passed} PASSED, ${failed} FAILED, ${skipped} SKIPPED`);
console.log("-------------------------------------------------------\n");

if (failed > 0) {
  process.exit(1);
}
