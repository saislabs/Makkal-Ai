/**
 * MAKKAL AI – Phase 4.1 Real HTTP Route Forged App Check & Staging Guardrail Verification
 *
 * Uses an ephemeral in-memory 2048-bit RSA keypair to initialize real Firebase Admin SDK
 * (`adminAppCheck = getAppCheck(app)`) in memory—zero production credentials touched—and invokes
 * actual Next.js API route handlers (`POST /api/ai/chat`, `/api/ai/feedback`,
 * `/api/public/feedback`, `/api/auth/login`) cleanly.
 */

import assert from "node:assert/strict";
import crypto from "node:crypto";
import { validateStagingTarget } from "./guard-staging-target.mjs";

// Configure isolated staging test Admin SDK credentials IN MEMORY ONLY before importing routes
const { privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

process.env.FIREBASE_SERVICE_ACCOUNT_KEY = "";
process.env.FIREBASE_PROJECT_ID = "makkal-ai-staging-sim";
process.env.FIREBASE_CLIENT_EMAIL = "staging-sim@makkal-ai-staging-sim.iam.gserviceaccount.com";
process.env.FIREBASE_PRIVATE_KEY = privateKey;
process.env.SESSION_SECRET ||= "phase4-1-ephemeral-session-secret-min-32-chars-ok";
process.env.CHALLENGE_SECRET ||= "phase4-1-ephemeral-challenge-secret-min-32-chars-ok";

const { NextRequest } = await import("next/server");
const { adminAppCheck } = await import("../src/lib/firebase/admin");
const chatRoute = await import("../src/app/api/ai/chat/route");
const aiFeedbackRoute = await import("../src/app/api/ai/feedback/route");
const publicFeedbackRoute = await import("../src/app/api/public/feedback/route");
const loginRoute = await import("../src/app/api/auth/login/route");

assert.ok(adminAppCheck, "Real Firebase Admin AppCheck verifier must initialize in staging backend");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err instanceof Error ? err.stack || err.message : String(err)}`);
    failed += 1;
  }
}

console.log("\n=======================================================");
console.log("  MAKKAL AI – PHASE 4.1 STAGING BACKEND & APP CHECK SUITE");
console.log("=======================================================\n");

const FORGED_APPCHECK_TOKEN =
  "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJpc3MiOiJodHRwczovL2ZpcmViYXNlYXBwY2hlY2suZ29vZ2xlYXBpcy5jb20vMTIzIiwic3ViIjoiMToxMjM6d2ViOmZha2UiLCJleHAiOjk5OTk5OTk5OTl9.forgedsig";

function buildJsonReq(urlPath, body, extraHeaders = {}) {
  return new NextRequest(`http://localhost:3000${urlPath}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
      "x-forwarded-host": "localhost:3000",
      "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 200) + 1}`,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
}

await test("Forged X-Firebase-AppCheck rejected HTTP 401 across ALL 4 protected routes in Monitor Mode (APP_CHECK_ENFORCED=false)", async () => {
  const prev = process.env.APP_CHECK_ENFORCED;
  process.env.APP_CHECK_ENFORCED = "false";
  try {
    const routes = [
      ["/api/ai/chat", chatRoute.POST, { message: "Income certificate?", language: "en" }],
      ["/api/ai/feedback", aiFeedbackRoute.POST, { messageId: "m1", conversationId: "c1", type: "helpful" }],
      ["/api/public/feedback", publicFeedbackRoute.POST, { citizen_name: "Citizen", contact: "test@example.com", service_topic: "Income", feedback_text: "Good guide", rating: 5 }],
      ["/api/auth/login", loginRoute.POST, { email: "test@staging.local", password: "Password123!", challengeToken: "x", challengeAnswer: "123456" }],
    ];

    for (const [routePath, handler, payload] of routes) {
      const res = await handler(
        buildJsonReq(routePath, payload, { "X-Firebase-AppCheck": FORGED_APPCHECK_TOKEN })
      );
      const data = await res.json();
      assert.equal(res.status, 401, `Expected 401 on ${routePath} for forged App Check token, got ${res.status}`);
      assert.equal(data.error, "APP_CHECK_FAILED");
    }
  } finally {
    if (prev === undefined) delete process.env.APP_CHECK_ENFORCED;
    else process.env.APP_CHECK_ENFORCED = prev;
  }
});

await test("Monitor Mode (APP_CHECK_ENFORCED=false) permits keyless browser chat fallback HTTP 200", async () => {
  const prev = process.env.APP_CHECK_ENFORCED;
  process.env.APP_CHECK_ENFORCED = "false";
  try {
    const res = await chatRoute.POST(
      buildJsonReq("/api/ai/chat", { message: "Income certificate steps", language: "en" })
    );
    const data = await res.json();
    assert.equal(res.status, 200, `Expected 200 in monitor mode without header, got ${res.status}`);
    assert.equal(data.success, true);
  } finally {
    if (prev === undefined) delete process.env.APP_CHECK_ENFORCED;
    else process.env.APP_CHECK_ENFORCED = prev;
  }
});

await test("Strict Mode (APP_CHECK_ENFORCED=true) fails closed HTTP 401 when X-Firebase-AppCheck header missing", async () => {
  const prev = process.env.APP_CHECK_ENFORCED;
  process.env.APP_CHECK_ENFORCED = "true";
  try {
    const routes = [
      ["/api/ai/chat", chatRoute.POST, { message: "Income certificate?", language: "en" }],
      ["/api/ai/feedback", aiFeedbackRoute.POST, { messageId: "m1", conversationId: "c1", type: "helpful" }],
      ["/api/public/feedback", publicFeedbackRoute.POST, { citizen_name: "Citizen", contact: "test@example.com", service_topic: "Income", feedback_text: "Good", rating: 5 }],
      ["/api/auth/login", loginRoute.POST, { email: "test@staging.local", password: "Password123!", challengeToken: "x", challengeAnswer: "123456" }],
    ];
    for (const [routePath, handler, payload] of routes) {
      const res = await handler(buildJsonReq(routePath, payload));
      const data = await res.json();
      assert.equal(res.status, 401, `Expected 401 strict enforcement on ${routePath}, got ${res.status}`);
      assert.equal(data.error, "APP_CHECK_FAILED");
    }
  } finally {
    if (prev === undefined) delete process.env.APP_CHECK_ENFORCED;
    else process.env.APP_CHECK_ENFORCED = prev;
  }
});

await test("Staging Target Guardrail refuses production targets and accepts isolated staging config", () => {
  assert.equal(
    validateStagingTarget({ STAGING_FIREBASE_PROJECT_ID: "makkal-ai-12651", APP_CHECK_ENFORCED: "false" }).valid,
    false,
    "Guardrail must block production Firebase project ID"
  );
  assert.equal(
    validateStagingTarget({
      STAGING_FIREBASE_PROJECT_ID: "makkal-ai-staging",
      STAGING_BASE_URL: "https://makkal-ai.vercel.app",
      APP_CHECK_ENFORCED: "false",
    }).valid,
    false,
    "Guardrail must block production domain"
  );
  assert.equal(
    validateStagingTarget({
      STAGING_FIREBASE_PROJECT_ID: "makkal-ai-staging",
      VERCEL_ENV: "production",
      APP_CHECK_ENFORCED: "false",
    }).valid,
    false,
    "Guardrail must block VERCEL_ENV=production"
  );
  assert.equal(
    validateStagingTarget({
      STAGING_FIREBASE_PROJECT_ID: "makkal-ai-staging",
      APP_CHECK_ENFORCED: "true",
    }).valid,
    false,
    "Guardrail must block initial APP_CHECK_ENFORCED=true without --post-telemetry-verified"
  );
  const ok = validateStagingTarget({
    STAGING_FIREBASE_PROJECT_ID: "makkal-ai-staging",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "makkal-ai-staging",
    FIREBASE_PROJECT_ID: "makkal-ai-staging",
    STAGING_BASE_URL: "https://makkal-ai-staging.vercel.app",
    APP_CHECK_ENFORCED: "false",
  });
  assert.equal(ok.valid, true, `Guardrail failed valid staging config: ${ok.errors.join("; ")}`);
});

console.log("\n-------------------------------------------------------");
console.log(`  PHASE 4.1 BACKEND & GUARDRAIL RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("-------------------------------------------------------\n");

if (failed > 0) {
  process.exit(1);
}
