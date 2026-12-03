/**
 * MAKKAL AI – Automated Security Verification Test Suite
 * Tests Authentication, RBAC, HMAC Token Integrity, Brute-Force Lockout,
 * CSRF Defense, Formula Injection Neutralization, PII Scrubbing, and Rule Constraints.
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

console.log("\n=======================================================");
console.log("  MAKKAL AI – Production-Grade Security Test Suite     ");
console.log("=======================================================\n");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    process.stdout.write(`  ▶ RUNS: ${name} ... `);
    await fn();
    console.log(`\x1b[32m✔ PASS\x1b[0m`);
    passed++;
  } catch (err) {
    console.log(`\x1b[31m✖ FAIL\x1b[0m`);
    console.error("    Error:", err.message);
    if (err.stack) console.error("    Stack:", err.stack.split("\n")[1]);
    failed++;
  }
}

// -----------------------------------------------------------------------------
// 1. Cryptographic Session Token & Tamper Resistance Tests
// -----------------------------------------------------------------------------
import {
  signSessionToken,
  verifySessionToken,
  revokeSessionToken,
  verifySessionTokenDistributed,
} from "../src/lib/security/token.ts";
import { verifyAppCheckRequest } from "../src/lib/security/app-check.ts";

await test("Security: HMAC-SHA256 session token generation and verification", () => {
  const payload = {
    uid: "test-admin-1",
    email: "admin@makkal.tn.gov.in",
    displayName: "GovTech Admin",
    role: "SUPER_ADMIN",
    issuedAt: Date.now(),
    expiresAt: Date.now() + 3600 * 1000,
  };

  const token = signSessionToken(payload);
  assert.ok(token.includes("."));

  const verified = verifySessionToken(token);
  assert.ok(verified !== null);
  assert.strictEqual(verified?.email, "admin@makkal.tn.gov.in");
  assert.strictEqual(verified?.role, "SUPER_ADMIN");
});

await test("Security: Rejects tampered session tokens (tampered role/payload)", () => {
  const payload = {
    uid: "editor-1",
    email: "editor@makkal.tn.gov.in",
    displayName: "Editor",
    role: "EDITOR",
    issuedAt: Date.now(),
    expiresAt: Date.now() + 3600 * 1000,
  };

  const token = signSessionToken(payload);
  const [encodedPayload, signature] = token.split(".");

  // Attempt to escalate role to SUPER_ADMIN without changing signature
  const decodedJson = Buffer.from(encodedPayload, "base64url").toString("utf-8");
  const tamperedJson = decodedJson.replace('"EDITOR"', '"SUPER_ADMIN"');
  const tamperedPayload = Buffer.from(tamperedJson, "utf-8").toString("base64url");

  const forgedToken = `${tamperedPayload}.${signature}`;
  const result = verifySessionToken(forgedToken);

  assert.strictEqual(result, null, "Forged token signature must be rejected");
});

await test("Security: Rejects expired session tokens", () => {
  const expiredPayload = {
    uid: "test-admin-1",
    email: "admin@makkal.tn.gov.in",
    displayName: "Admin",
    role: "SUPER_ADMIN",
    issuedAt: Date.now() - 7200 * 1000,
    expiresAt: Date.now() - 1000, // Expired 1 second ago
  };

  const token = signSessionToken(expiredPayload);
  const verified = verifySessionToken(token);
  assert.strictEqual(verified, null, "Expired token must be rejected");
});

// -----------------------------------------------------------------------------
// 2. Brute-Force Rate Limiting & Account Lockout Tests
// -----------------------------------------------------------------------------
import {
  checkLoginRateLimit,
  recordLoginAttempt,
} from "../src/lib/security/rate-limit.ts";

await test("Security: Account lockout triggered after 5 consecutive failed logins", async () => {
  const testIp = "192.168.1.100";
  const testEmail = "officer-test@makkal.tn.gov.in";

  // Simulate 4 failed attempts
  for (let i = 0; i < 4; i++) {
    await recordLoginAttempt(testIp, testEmail, false);
  }

  let check = await checkLoginRateLimit(testIp, testEmail);
  assert.strictEqual(check.isLocked, undefined);

  // 5th failed attempt triggers lockout
  await recordLoginAttempt(testIp, testEmail, false);
  check = await checkLoginRateLimit(testIp, testEmail);

  assert.strictEqual(check.success, false);
  assert.strictEqual(check.isLocked, true);
  assert.ok(check.lockedUntilSeconds && check.lockedUntilSeconds > 0);

  // Reset
  await recordLoginAttempt(testIp, testEmail, true);
  check = await checkLoginRateLimit(testIp, testEmail);
  assert.strictEqual(check.success, true);
});

// -----------------------------------------------------------------------------
// 2.5. Human Verification Challenge (Anti-Brute-Force CAPTCHA) Tests
// -----------------------------------------------------------------------------
import {
  createHumanChallenge,
  verifyHumanChallenge,
  signChallengePayload,
} from "../src/lib/security/challenge.ts";

await test("Security: Human verification accepts valid single-use answer and blocks replay attacks", async () => {
  const challenge = createHumanChallenge("K7M9P2");
  assert.ok(challenge.challengeToken.includes("."));
  assert.ok(challenge.imageDataUrl.startsWith("data:image/svg+xml;base64,"));

  // Case-insensitive valid answer passes on first attempt
  const firstAttempt = await verifyHumanChallenge(challenge.challengeToken, "k7m9p2");
  assert.strictEqual(firstAttempt.valid, true);

  // Replay attempt with the same token MUST be rejected
  const replayAttempt = await verifyHumanChallenge(challenge.challengeToken, "K7M9P2");
  assert.strictEqual(replayAttempt.valid, false);
});

await test("Security: Human verification rejects wrong code, tampered tokens, and expired challenges", async () => {
  // Wrong answer fails and burns token
  const wrongChallenge = createHumanChallenge("AB34CD");
  const wrongRes = await verifyHumanChallenge(wrongChallenge.challengeToken, "WRONG1");
  assert.strictEqual(wrongRes.valid, false);
  // Even retrying with the right code on the same burned token fails
  const retryAfterWrong = await verifyHumanChallenge(wrongChallenge.challengeToken, "AB34CD");
  assert.strictEqual(retryAfterWrong.valid, false);

  // Tampered signature fails
  const [payloadPart] = wrongChallenge.challengeToken.split(".");
  assert.strictEqual((await verifyHumanChallenge(`${payloadPart}.forgedsig`, "AB34CD")).valid, false);

  // Expired challenge fails
  const expiredToken = signChallengePayload({
    nonce: "expired-nonce-1",
    answerHash: "0000",
    expiresAt: Date.now() - 1000,
  });
  assert.strictEqual((await verifyHumanChallenge(expiredToken, "AB34CD")).valid, false);
});

// -----------------------------------------------------------------------------
// 2.6. Scrypt Password & HMAC Email Credential Verification Tests
// -----------------------------------------------------------------------------
import {
  hashPassword,
  verifyPassword,
  computeEmailHmac,
  verifyEmailHmac,
} from "../src/lib/security/password.ts";

await test("Security: scrypt salted password hashing & constant-time verification", () => {
  const secret = "unit-test-secret-key-2026";
  const hash1 = hashPassword("StrongPass#2026");
  const hash2 = hashPassword("StrongPass#2026");

  // Unique per-salt hash
  assert.ok(hash1.startsWith("scrypt:"));
  assert.notStrictEqual(hash1, hash2);

  // Correct password passes; wrong or malformed fails
  assert.strictEqual(verifyPassword("StrongPass#2026", hash1), true);
  assert.strictEqual(verifyPassword("WrongPass#2026", hash1), false);
  assert.strictEqual(verifyPassword("StrongPass#2026", "invalid-format"), false);

  // Email HMAC verification
  const digest = computeEmailHmac("Officer@Example.com", secret);
  assert.strictEqual(verifyEmailHmac("  officer@example.com ", digest, secret), true);
  assert.strictEqual(verifyEmailHmac("other@example.com", digest, secret), false);
  assert.strictEqual(verifyEmailHmac("officer@example.com", digest, "wrong-secret"), false);
});

// -----------------------------------------------------------------------------
// 3. CSRF & Origin Verification Tests
// -----------------------------------------------------------------------------
import { verifyCsrfOrigin } from "../src/lib/security/csrf.ts";

await test("Security: verifyCsrfOrigin allows matching host origin and blocks foreign origin", () => {
  // Safe GET passes
  const getReq = new Request("http://localhost:3000/api/admin/services", {
    method: "GET",
  });
  assert.strictEqual(verifyCsrfOrigin(getReq), true);

  // Matching origin on POST passes
  const validPostReq = new Request("http://localhost:3000/api/admin/services", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
    },
  });
  assert.strictEqual(verifyCsrfOrigin(validPostReq), true);

  // Foreign origin on POST blocked
  const maliciousPostReq = new Request("http://localhost:3000/api/admin/services", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "https://evil-attacker-site.com",
    },
  });
  assert.strictEqual(verifyCsrfOrigin(maliciousPostReq), false);
});

// -----------------------------------------------------------------------------
// 4. Formula Injection & Input Sanitization Tests
// -----------------------------------------------------------------------------
import {
  sanitizeText,
  sanitizeCsvCell,
  sanitizeUrl,
  scrubPII,
} from "../src/lib/security/sanitize.ts";

await test("Security: sanitizeCsvCell neutralizes spreadsheet formula injection (DDE attacks)", () => {
  const formulaPayload1 = "=cmd|'/c calc'!A0";
  const formulaPayload2 = "@SUM(1+1)*cmd|' /C notepad'!A0";
  const formulaPayload3 = "+1+cmd|'/C calc'!A0";
  const formulaPayload4 = "-1+cmd|'/C calc'!A0";

  assert.strictEqual(sanitizeCsvCell(formulaPayload1), "'=cmd|'/c calc'!A0");
  assert.strictEqual(sanitizeCsvCell(formulaPayload2), "'@SUM(1+1)*cmd|' /C notepad'!A0");
  assert.strictEqual(sanitizeCsvCell(formulaPayload3), "'+1+cmd|'/C calc'!A0");
  assert.strictEqual(sanitizeCsvCell(formulaPayload4), "'-1+cmd|'/C calc'!A0");

  // Normal text untouched
  assert.strictEqual(sanitizeCsvCell("Income Certificate"), "Income Certificate");
});

await test("Security: sanitizeText strips HTML tags, script execution and javascript pseudo-protocols", () => {
  const xssPayload = "<script>alert('XSS')</script><b>Government Scheme</b><iframe src='evil.com'></iframe>";
  const cleaned = sanitizeText(xssPayload);

  assert.strictEqual(cleaned.includes("<script>"), false);
  assert.strictEqual(cleaned.includes("<iframe"), false);
  assert.strictEqual(cleaned.includes("alert"), false);
  assert.strictEqual(cleaned, "Government Scheme");
});

await test("Security: sanitizeUrl enforces HTTP/HTTPS and rejects javascript/data schemes", () => {
  assert.strictEqual(sanitizeUrl("https://tnesevai.tn.gov.in"), "https://tnesevai.tn.gov.in/");
  assert.strictEqual(sanitizeUrl("javascript:alert(document.cookie)"), null);
  assert.strictEqual(sanitizeUrl("data:text/html;base64,PHNjcmlwdD4="), null);
  assert.strictEqual(sanitizeUrl("ftp://files.example.com"), null);
});

await test("Security: scrubPII redacts Aadhaar numbers, PAN cards, and OTPs from logs", () => {
  const citizenInput = "My Aadhaar is 5432 1098 7654 and my PAN is ABCDE1234F. My OTP: 987654";
  const scrubbed = scrubPII(citizenInput);

  assert.strictEqual(scrubbed.includes("5432 1098 7654"), false);
  assert.strictEqual(scrubbed.includes("ABCDE1234F"), false);
  assert.strictEqual(scrubbed.includes("987654"), false);
  assert.ok(scrubbed.includes("[REDACTED_AADHAAR]"));
  assert.ok(scrubbed.includes("[REDACTED_PAN]"));
  assert.ok(scrubbed.includes("[REDACTED]"));
});

// -----------------------------------------------------------------------------
// 5. Firebase Security Rules Static Audit
// -----------------------------------------------------------------------------
await test("Security Rules: firestore.rules enforces Default Deny & AI conversation privacy", () => {
  const rules = fs.readFileSync(path.resolve("firestore.rules"), "utf-8");

  // Verify Default Deny
  assert.ok(rules.includes("match /{document=**}"));
  assert.ok(rules.includes("allow read, write: if false;"));

  // Verify AI conversations are NOT publicly readable or writable
  const aiIndex = rules.indexOf("match /aiConversations/{convId}");
  assert.ok(aiIndex !== -1);
  const aiSection = rules.slice(aiIndex, aiIndex + 250);
  assert.ok(aiSection.includes("allow read, write: if false;"));

  // Verify Audit logs are never client writable
  const auditIndex = rules.indexOf("match /auditLogs/{logId}");
  assert.ok(auditIndex !== -1);
  const auditSection = rules.slice(auditIndex, auditIndex + 150);
  assert.ok(auditSection.includes("allow write: if false;"));
});

await test("Security: Rate limit remains read-only on check and locks out after 5 recorded failures", async () => {
  const testIp = "198.51.100.77";
  const testEmail = "lockout-check@example.com";
  for (let i = 0; i < 6; i++) {
    const preCheck = await checkLoginRateLimit(testIp, testEmail);
    assert.strictEqual(preCheck.success, true, "checkLoginRateLimit must be read-only and never increment counter");
  }
  for (let i = 1; i <= 5; i++) {
    await recordLoginAttempt(testIp, testEmail, false);
  }
  const lockedCheck = await checkLoginRateLimit(testIp, testEmail);
  assert.strictEqual(lockedCheck.success, false, "Locked IP+email must be denied after 5 failures");
});

await test("Security: Distributed session revocation invalidates active tokens on logout", async () => {
  const payload = {
    uid: "revoke-test-1",
    email: "admin@makkal.tn.gov.in",
    displayName: "Admin",
    role: "SUPER_ADMIN",
    issuedAt: Date.now(),
    expiresAt: Date.now() + 3600 * 1000,
  };
  const token = signSessionToken(payload);
  assert.ok((await verifySessionTokenDistributed(token)) !== null);
  await revokeSessionToken(token, payload.expiresAt);
  assert.strictEqual(await verifySessionTokenDistributed(token), null, "Revoked session token must fail verification");
});

await test("Security: App Check monitor vs enforced mode verification", async () => {
  const prev = process.env.APP_CHECK_ENFORCED;
  try {
    process.env.APP_CHECK_ENFORCED = "false";
    const monReq = new Request("http://localhost:3000/api/ai/chat", { method: "POST" });
    const monRes = await verifyAppCheckRequest(monReq);
    assert.strictEqual(monRes.allowed, true);
    assert.strictEqual(monRes.mode, "monitor");

    process.env.APP_CHECK_ENFORCED = "true";
    const enfReq = new Request("http://localhost:3000/api/ai/chat", { method: "POST" });
    const enfRes = await verifyAppCheckRequest(enfReq);
    assert.strictEqual(enfRes.allowed, false);
    assert.strictEqual(enfRes.mode, "enforced");
  } finally {
    if (prev === undefined) delete process.env.APP_CHECK_ENFORCED;
    else process.env.APP_CHECK_ENFORCED = prev;
  }
});

await test("Security Rules: firestore.rules denies client access to internal _security collections", () => {
  const rules = fs.readFileSync(path.resolve("firestore.rules"), "utf-8");
  assert.ok(rules.includes("match /_securityRateLimits/{id}"));
  assert.ok(rules.includes("match /_securityNonces/{nonce}"));
  assert.ok(rules.includes("match /_securityRevokedTokens/{digest}"));
});

await test("Security Rules: storage.rules restricts document uploads to authorized admins and blocks SVG", () => {
  const storageRules = fs.readFileSync(path.resolve("storage.rules"), "utf-8");

  assert.ok(storageRules.includes("match /{allPaths=**}"));
  assert.ok(storageRules.includes("allow read, write: if false;"));
  assert.ok(storageRules.includes("match /admin_imports/{fileName}"));
  assert.ok(storageRules.includes("allow read, write: if false;"));
  assert.ok(storageRules.includes("image/svg+xml"), "storage.rules must explicitly block SVG uploads under /images");
});

await test("Security Hardening: sanitizeText keeps '<' math while stripping HTML/SVG, formatCsvField & SSRF hostname checks", async () => {
  const sanitizeMod = await import("../src/lib/security/sanitize.ts");
  const mathText = sanitizeMod.sanitizeText("Annual household income < 2.5L & >= 1.5L");
  assert.ok(mathText.includes("< 2.5L"), `Comparison text must be preserved cleanly, got: ${mathText}`);

  const strippedXss = sanitizeMod.sanitizeText('<svg onload="alert(1)">Safe<script>evil()</script><img src=x');
  assert.strictEqual(strippedXss.includes("<svg"), false);
  assert.strictEqual(strippedXss.includes("<script"), false);
  assert.strictEqual(strippedXss.includes("<img"), false);
  assert.ok(strippedXss.includes("Safe"));

  const csvFormula = sanitizeMod.formatCsvField('=HYPERLINK("https://evil.example","Click")');
  assert.ok(csvFormula.startsWith('"\'='), `CSV formula must be quoted with leading apostrophe, got: ${csvFormula}`);

  assert.strictEqual(sanitizeMod.isPrivateOrReservedHostname("169.254.169.254"), true);
  assert.strictEqual(sanitizeMod.isPrivateOrReservedHostname("127.0.0.1"), true);
  assert.strictEqual(sanitizeMod.isPrivateOrReservedHostname("0x7f000001"), true);
  assert.strictEqual(sanitizeMod.isPrivateOrReservedHostname("www.tnesevai.tn.gov.in"), false);
});

console.log("\n-------------------------------------------------------");
console.log(`  RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("-------------------------------------------------------\n");

if (failed > 0) {
  process.exit(1);
} else {
  console.log("  All Production Security Test Suites Passed! 🛡️\n");
}
