/**
 * MAKKAL AI – Phase 3 Security, TTL, App Check, Header & Secret Isolation Verification
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Load non-empty .env.local keys safely (never printing any values)
const envLocalPath = path.resolve(".env.local");
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k] && v) {
      process.env[k] = v;
    }
  }
}

process.env.SESSION_SECRET ||= "phase3-ephemeral-session-secret-min-32-chars-ok";
process.env.CHALLENGE_SECRET ||= "phase3-ephemeral-challenge-secret-min-32-chars-ok";

const { verifyAppCheckRequest } = await import("../src/lib/security/app-check");
const {
  createHumanChallenge,
  signChallengePayload,
  verifyHumanChallenge,
} = await import("../src/lib/security/challenge");
const {
  signSessionToken,
  verifySessionToken,
  verifySessionTokenDistributed,
  revokeSessionToken,
  isSessionTokenRevoked,
} = await import("../src/lib/security/token");
const {
  checkRateLimit,
  checkLoginRateLimit,
  recordLoginAttempt,
} = await import("../src/lib/security/rate-limit");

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
console.log("  MAKKAL AI – PHASE 3 RELEASE SECURITY TEST SUITE");
console.log("=======================================================\n");

await test("TTL Schema: rate-limit, challenge, and token persist native Timestamp/Date ttlAt alongside expiresAt", () => {
  for (const relPath of [
    "src/lib/security/rate-limit.ts",
    "src/lib/security/challenge.ts",
    "src/lib/security/token.ts",
  ]) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    assert.ok(src.includes("ttlAt: new Date("), `${relPath} must write Date/Timestamp ttlAt for Cloud Firestore TTL`);
    assert.ok(src.includes("expiresAt"), `${relPath} must retain synchronous numeric expiresAt checks`);
  }
  const docs = fs.readFileSync(path.resolve("docs/FIREBASE_SECURITY_AND_APP_CHECK.md"), "utf8");
  assert.ok(docs.includes("gcloud firestore fields ttls update ttlAt"), "Docs must specify ttlAt TTL policy commands");
  assert.ok(docs.includes("Emergency Rollback Procedure"), "Docs must include App Check emergency rollback procedure");
});

await test("App Check: Monitor vs Strict Enforced vs Forged/Valid Token Verification", async () => {
  const prevEnforced = process.env.APP_CHECK_ENFORCED;
  const mockVerifier = {
    verifyToken: async (token) => {
      if (token === "valid-appcheck-jwt-token") {
        return { appId: "1:907271654911:web:test" };
      }
      throw new Error("auth/invalid-app-check-token");
    },
  };

  try {
    process.env.APP_CHECK_ENFORCED = "false";
    const keylessMonitor = await verifyAppCheckRequest(
      new Request("https://makkal.test/api/ai/chat", { method: "POST" }),
      mockVerifier
    );
    assert.equal(keylessMonitor.allowed, true);
    assert.equal(keylessMonitor.verified, false);
    assert.equal(keylessMonitor.mode, "monitor");

    const validMonitor = await verifyAppCheckRequest(
      new Request("https://makkal.test/api/ai/chat", {
        method: "POST",
        headers: { "X-Firebase-AppCheck": "valid-appcheck-jwt-token" },
      }),
      mockVerifier
    );
    assert.equal(validMonitor.allowed, true);
    assert.equal(validMonitor.verified, true);

    const forgedReq = new Request("https://makkal.test/api/ai/chat", {
      method: "POST",
      headers: { "X-Firebase-AppCheck": "eyJhbGciOiJub25lIn0.eyJzdWIiOiJmb3JnZWQifQ.bad" },
    });
    const forgedMonitor = await verifyAppCheckRequest(forgedReq, mockVerifier);
    assert.equal(forgedMonitor.allowed, false, "Forged App Check header must be rejected even in monitor mode");
    assert.equal(forgedMonitor.statusCode, 401);

    process.env.APP_CHECK_ENFORCED = "true";
    const keylessEnforced = await verifyAppCheckRequest(
      new Request("https://makkal.test/api/ai/chat", { method: "POST" }),
      mockVerifier
    );
    assert.equal(keylessEnforced.allowed, false, "Missing header must fail closed when APP_CHECK_ENFORCED=true");
    assert.equal(keylessEnforced.statusCode, 401);

    const noSdkEnforced = await verifyAppCheckRequest(forgedReq, null);
    assert.equal(noSdkEnforced.allowed, false, "Unavailable Admin verifier must fail closed when APP_CHECK_ENFORCED=true");
    assert.equal(noSdkEnforced.statusCode, 503);

    const validEnforced = await verifyAppCheckRequest(
      new Request("https://makkal.test/api/ai/chat", {
        method: "POST",
        headers: { "X-Firebase-AppCheck": "valid-appcheck-jwt-token" },
      }),
      mockVerifier
    );
    assert.equal(validEnforced.allowed, true);
    assert.equal(validEnforced.verified, true);
    assert.equal(validEnforced.mode, "enforced");
  } finally {
    if (prevEnforced === undefined) {
      delete process.env.APP_CHECK_ENFORCED;
    } else {
      process.env.APP_CHECK_ENFORCED = prevEnforced;
    }
  }
});

await test("CAPTCHA Challenge: single-attempt anti-oracle burn, tamper rejection, replay burn, and expiry rejection", async () => {
  // Wrong attempt must consume nonce immediately (preventing oracle retries on same challenge)
  const wrongTarget = createHumanChallenge("AB99XY");
  const wrong = await verifyHumanChallenge(wrongTarget.challengeToken, "WRONG1");
  assert.equal(wrong.valid, false);
  const retryAfterWrong = await verifyHumanChallenge(wrongTarget.challengeToken, "AB99XY");
  assert.equal(retryAfterWrong.valid, false, "Consumed nonce after failed attempt must not allow second guess");

  // Tampered HMAC signature rejected
  const issued = createHumanChallenge("MK74TX");
  assert.ok(issued.challengeToken.includes("."));
  assert.ok(issued.expiresAt > Date.now());
  const tamperedToken = issued.challengeToken.slice(0, -4) + "AAAA";
  const tampered = await verifyHumanChallenge(tamperedToken, "MK74TX");
  assert.equal(tampered.valid, false);

  // Fresh token accepts valid code ONCE and burns replay
  const first = await verifyHumanChallenge(issued.challengeToken, "mk74tx");
  assert.equal(first.valid, true, `Expected first valid challenge verification, got: ${first.reason}`);

  const replay = await verifyHumanChallenge(issued.challengeToken, "MK74TX");
  assert.equal(replay.valid, false, "Replayed challenge nonce must be rejected after single use");

  const expiredToken = signChallengePayload({
    nonce: crypto.randomUUID(),
    answerHash: "expired-hash",
    expiresAt: Date.now() - 5000,
  });
  const expiredRes = await verifyHumanChallenge(expiredToken, "MK74TX");
  assert.equal(expiredRes.valid, false);
});

await test("Session Token: signature, expiration, and revocation block token across verification calls", async () => {
  const now = Date.now();
  const payload = {
    uid: "officer_1",
    email: "officer@makkal.test",
    displayName: "Officer",
    role: "ADMIN",
    issuedAt: now,
    expiresAt: now + 60_000,
  };
  const token = signSessionToken(payload);
  assert.equal(verifySessionToken(token)?.uid, "officer_1");
  assert.equal((await verifySessionTokenDistributed(token))?.uid, "officer_1");

  const tampered = token.slice(0, -3) + "xyz";
  assert.equal(verifySessionToken(tampered), null);

  await revokeSessionToken(token, payload.expiresAt);
  assert.equal(await isSessionTokenRevoked(token), true);
  assert.equal(await verifySessionTokenDistributed(token), null, "Revoked token must fail distributed check");

  const expired = signSessionToken({ ...payload, issuedAt: now - 120_000, expiresAt: now - 10_000 });
  assert.equal(verifySessionToken(expired), null);
});

await test("Rate Limiting & Brute-Force Lockout: blocks excess requests and resets on successful login", async () => {
  const key = `phase3-rl-${crypto.randomUUID()}`;
  const r1 = await checkRateLimit(key, 2, 60_000);
  const r2 = await checkRateLimit(key, 2, 60_000);
  const r3 = await checkRateLimit(key, 2, 60_000);
  assert.equal(r1.success, true);
  assert.equal(r2.success, true);
  assert.equal(r3.success, false);
  assert.equal(r3.remaining, 0);
  assert.ok(r3.resetInSeconds > 0);

  const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`;
  const email = "brute@makkal.test";
  for (let i = 0; i < 6; i++) {
    await recordLoginAttempt(ip, email, false);
  }
  const locked = await checkLoginRateLimit(ip, email);
  assert.equal(locked.success, false, "Brute-force threshold must lock login IP+email");
  assert.equal(locked.isLocked, true);

  await recordLoginAttempt(ip, email, true);
  const cleared = await checkLoginRateLimit(ip, email);
  assert.equal(cleared.success, true);
});

await test("Next.js Headers & CSP: enforces security headers and allows reCAPTCHA Enterprise for App Check", async () => {
  const mod = await import("../next.config.mjs");
  const nextConfig = mod.default;
  assert.equal(nextConfig.poweredByHeader, false);
  const entries = await nextConfig.headers();
  const rootHeaders = entries.find((e) => e.source === "/(.*)")?.headers || [];
  const headerMap = Object.fromEntries(rootHeaders.map((h) => [h.key.toLowerCase(), h.value]));

  assert.equal(headerMap["x-frame-options"], "DENY");
  assert.equal(headerMap["x-content-type-options"], "nosniff");
  assert.ok(headerMap["strict-transport-security"]?.includes("max-age=63072000"));

  const csp = headerMap["content-security-policy"] || "";
  assert.ok(csp.includes("frame-ancestors 'none'"));
  assert.ok(csp.includes("object-src 'none'"));
  assert.ok(csp.includes("https://www.google.com/recaptcha/"), "CSP must allow reCAPTCHA Enterprise script/frame");
  assert.ok(csp.includes("https://www.gstatic.com/recaptcha/"), "CSP must allow reCAPTCHA Enterprise static scripts");
  assert.ok(csp.includes("frame-src "), "CSP must define frame-src for reCAPTCHA Enterprise");
});

await test("Secret Hygiene & Cookie Flags: server secrets isolated from client components and .env protected", () => {
  const forbiddenInClient = [
    "GEMINI_API_KEY",
    "SESSION_SECRET",
    "CHALLENGE_SECRET",
    "FIREBASE_PRIVATE_KEY",
    "FIREBASE_SERVICE_ACCOUNT_KEY",
    "ADMIN_AUTH_EMAIL_HMAC",
    "ADMIN_AUTH_PASSWORD_HASH",
  ];

  function walk(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) out.push(full);
    }
    return out;
  }

  for (const file of walk(path.resolve("src"))) {
    const content = fs.readFileSync(file, "utf8");
    const isClient = content.startsWith('"use client"') || content.startsWith("'use client'");
    if (isClient) {
      for (const secretName of forbiddenInClient) {
        assert.ok(!content.includes(secretName), `Client file ${file} references server secret ${secretName}`);
      }
    }
  }

  const gitignore = fs.readFileSync(path.resolve(".gitignore"), "utf8");
  assert.ok(gitignore.includes(".env.local"), ".gitignore must ignore .env.local");
  assert.ok(gitignore.includes(".env"), ".gitignore must ignore .env");

  const loginRoute = fs.readFileSync(path.resolve("src/app/api/auth/login/route.ts"), "utf8");
  assert.ok(loginRoute.includes("httpOnly: true"));
  assert.ok(loginRoute.includes('sameSite: "lax"'));
  assert.ok(loginRoute.includes("secure:"));
});

console.log("\n-------------------------------------------------------");
console.log(`  PHASE 3 SECURITY RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("-------------------------------------------------------\n");

if (failed > 0) {
  process.exit(1);
}
