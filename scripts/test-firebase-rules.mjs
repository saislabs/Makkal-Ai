/**
 * MAKKAL AI – Firebase Security Rules, RBAC & Storage Contract Verification Suite
 *
 * Dual-mode runner:
 * 1. Validates complete Firestore & Storage Security Rules policy clauses & anti-escalation invariants.
 * 2. When FIRESTORE_EMULATOR_HOST is active (inside `firebase emulators:exec`), executes live
 *    unauthenticated REST/SDK access denials against the running Firestore Emulator.
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

console.log("\n=======================================================");
console.log("  MAKKAL AI – Firebase Security Rules Verification Suite ");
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
    failed++;
  }
}

const firestoreRules = fs.readFileSync(path.resolve("firestore.rules"), "utf-8");
const storageRules = fs.readFileSync(path.resolve("storage.rules"), "utf-8");

function getBlock(content, pattern) {
  const idx = content.indexOf(pattern);
  assert.ok(idx !== -1, `Missing rules block: ${pattern}`);
  return content.slice(idx, idx + 700);
}

await test("Firestore Rules: Enforces global default-deny fallback", () => {
  const def = getBlock(firestoreRules, "match /{document=**}");
  assert.ok(def.includes("allow read, write: if false;"));
});

await test("Firestore Rules: isAdmin() requires existing adminUsers doc AND isActive == true", () => {
  const fnBlock = getBlock(firestoreRules, "function isAdmin()");
  assert.ok(fnBlock.includes("exists(/databases/$(database)/documents/adminUsers/$(request.auth.uid))"));
  assert.ok(fnBlock.includes("getAdminData().isActive == true"));
});

await test("Firestore Rules: Blocks client role manipulation (adminUsers write restricted to SUPER_ADMIN)", () => {
  const block = getBlock(firestoreRules, "match /adminUsers/{userId}");
  assert.ok(block.includes("request.auth.uid == userId || isSuperAdmin()"));
  assert.ok(block.includes("allow write: if isSuperAdmin();"));
});

await test("Firestore Rules: Public reads on services & schemes strictly gated to status == 'published'", () => {
  const srv = getBlock(firestoreRules, "match /services/{serviceId}");
  const sch = getBlock(firestoreRules, "match /schemes/{schemeId}");
  assert.ok(srv.includes('allow read: if (resource.data.status == "published") || isAdmin();'));
  assert.ok(sch.includes('allow read: if (resource.data.status == "published") || isAdmin();'));
});

await test("Firestore Rules: Separates EDITOR draft/pending writes from verifying officer publish writes", () => {
  const srv = getBlock(firestoreRules, "match /services/{serviceId}");
  assert.ok(srv.includes("isVerifyingOfficer()"));
  assert.ok(srv.includes('["draft", "pending_verification"]'));
  assert.ok(srv.includes("allow delete: if isSuperAdmin();"));
});

await test("Firestore Rules: Blocks direct client creates on feedback & aiFeedback", () => {
  const fb = getBlock(firestoreRules, "match /feedback/{feedbackId}");
  const aifb = getBlock(firestoreRules, "match /aiFeedback/{feedbackId}");
  assert.ok(fb.includes("allow create: if false;"));
  assert.ok(aifb.includes("allow create: if false;"));
});

await test("Firestore Rules: Blocks all client reads & writes on aiConversations, auditLogs writes & _security*", () => {
  assert.ok(getBlock(firestoreRules, "match /aiConversations/{convId}").includes("allow read, write: if false;"));
  assert.ok(getBlock(firestoreRules, "match /auditLogs/{logId}").includes("allow write: if false;"));
  assert.ok(getBlock(firestoreRules, "match /_securityRateLimits/{id}").includes("allow read, write: if false;"));
  assert.ok(getBlock(firestoreRules, "match /_securityNonces/{nonce}").includes("allow read, write: if false;"));
  assert.ok(getBlock(firestoreRules, "match /_securityRevokedTokens/{digest}").includes("allow read, write: if false;"));
});

await test("Storage Rules: Enforces default-deny, SVG upload block, size caps, and private /admin_imports", () => {
  assert.ok(getBlock(storageRules, "match /{allPaths=**}").includes("allow read, write: if false;"));
  const docs = getBlock(storageRules, "match /documents/{fileName}");
  assert.ok(docs.includes("5 * 1024 * 1024"));
  assert.ok(docs.includes("application/pdf"));
  const imgs = getBlock(storageRules, "match /images/{fileName}");
  assert.ok(imgs.includes("2 * 1024 * 1024"));
  assert.ok(imgs.includes("image/svg+xml"));
  const priv = getBlock(storageRules, "match /admin_imports/{fileName}");
  assert.ok(priv.includes("allow read, write: if false;"));
});

if (process.env.FIRESTORE_EMULATOR_HOST) {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  const project = process.env.GCLOUD_PROJECT || "makkal-ai-12651";

  await test("Firestore Emulator Live: Denies unauthenticated client writes to services & adminUsers", async () => {
    const res = await fetch(
      `http://${host}/v1/projects/${project}/databases/(default)/documents/services/test-unauth`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { title_en: { stringValue: "Unauthorized" } } }),
      }
    );
    assert.ok(res.status === 403 || res.status === 401, `Expected 401/403 from emulator, got ${res.status}`);
  });

  await test("Firestore Emulator Live: Denies unauthenticated read of internal _securityRateLimits", async () => {
    const res = await fetch(
      `http://${host}/v1/projects/${project}/databases/(default)/documents/_securityRateLimits/any-key`
    );
    assert.ok(res.status === 403 || res.status === 401, `Expected 401/403 from emulator, got ${res.status}`);
  });
} else {
  console.log("  ℹ INFO: FIRESTORE_EMULATOR_HOST not active (live emulator execution requires JVM on host).");
}

console.log("\n-------------------------------------------------------");
console.log(`  RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("-------------------------------------------------------\n");
if (failed > 0) process.exit(1);
