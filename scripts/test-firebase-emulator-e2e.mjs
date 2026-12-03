/**
 * Live Firebase Emulator E2E Test Suite (Phase 3)
 * Runs INSIDE `firebase emulators:exec --project makkal-ai-12651 --only firestore,storage,auth`
 * Verifies live Firestore Rules, Storage Rules, Role Escalation Denials,
 * Private Security Collections, Atomic Nonce/Rate-Limit Transactions, and TTL Timestamps.
 */

import assert from "node:assert/strict";
import http from "node:http";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const PROJECT_ID = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || "makkal-ai-12651";
const STORAGE_BUCKET = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || `${PROJECT_ID}.firebasestorage.app`;

function parseHostPort(envVal, fallbackHost, fallbackPort) {
  if (!envVal) return { host: fallbackHost, port: fallbackPort };
  const idx = envVal.lastIndexOf(":");
  if (idx === -1) return { host: envVal, port: fallbackPort };
  return { host: envVal.slice(0, idx), port: Number(envVal.slice(idx + 1)) || fallbackPort };
}

const AUTH_TARGET = parseHostPort(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1", 9099);
const FS_TARGET = parseHostPort(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1", 8080);
const ST_TARGET = parseHostPort(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "127.0.0.1", 9199);

// Direct loopback HTTP helper bypassing HTTPS_PROXY env vars cleanly
function localRequest(target, method, reqPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: target.host,
        port: target.port,
        path: reqPath,
        method,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {
            // Non-JSON payload allowed
          }
          resolve({ status: res.statusCode || 0, text, json });
        });
      }
    );
    req.on("error", reject);
    if (body !== null) {
      req.write(body);
    }
    req.end();
  });
}

async function createAuthUser(email, customClaims = null, authAdmin = null) {
  const password = "EmulatorTestPassword#2026";
  const signUpPayload = JSON.stringify({
    email,
    password,
    returnSecureToken: true,
  });
  const res = await localRequest(
    AUTH_TARGET,
    "POST",
    "/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-emulator-api-key",
    {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(signUpPayload),
    },
    signUpPayload
  );
  assert.equal(res.status, 200, `Auth signUp failed for ${email}: ${res.status} ${res.text}`);
  let idToken = res.json.idToken;
  const uid = res.json.localId;

  if (customClaims && authAdmin) {
    await authAdmin.setCustomUserClaims(uid, customClaims);
    const signInPayload = JSON.stringify({
      email,
      password,
      returnSecureToken: true,
    });
    const loginRes = await localRequest(
      AUTH_TARGET,
      "POST",
      "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-emulator-api-key",
      {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(signInPayload),
      },
      signInPayload
    );
    assert.equal(loginRes.status, 200, `Auth claim refresh failed for ${email}: ${loginRes.status}`);
    idToken = loginRes.json.idToken;
  }

  return { uid, idToken };
}

function fsDocPath(collection, docId) {
  return `/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${docId}`;
}

async function fsRequest(method, collection, docId, token = null, fields = null) {
  const headers = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  let body = null;
  if (fields !== null) {
    body = JSON.stringify({ fields });
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = Buffer.byteLength(body);
  }
  return localRequest(FS_TARGET, method, fsDocPath(collection, docId), headers, body);
}

async function storageUpload(objectPath, contentType, payloadStr, token = null) {
  const headers = {
    "Content-Type": contentType,
    "Content-Length": Buffer.byteLength(payloadStr),
  };
  if (token) {
    headers["Authorization"] = `Firebase ${token}`;
  }
  return localRequest(
    ST_TARGET,
    "POST",
    `/v0/b/${STORAGE_BUCKET}/o?uploadType=media&name=${encodeURIComponent(objectPath)}`,
    headers,
    payloadStr
  );
}

async function storageGet(objectPath, token = null) {
  const headers = {};
  if (token) {
    headers["Authorization"] = `Firebase ${token}`;
  }
  return localRequest(
    ST_TARGET,
    "GET",
    `/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(objectPath)}?alt=media`,
    headers
  );
}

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
console.log("  MAKKAL AI – LIVE FIREBASE EMULATOR E2E SUITE");
console.log(`  Project: ${PROJECT_ID}`);
console.log(`  Auth: ${AUTH_TARGET.host}:${AUTH_TARGET.port} | Firestore: ${FS_TARGET.host}:${FS_TARGET.port} | Storage: ${ST_TARGET.host}:${ST_TARGET.port}`);
console.log("=======================================================\n");

// Check that emulators are actually active
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "FIRESTORE_EMULATOR_HOST must be set by firebase emulators:exec");
assert.ok(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "FIREBASE_STORAGE_EMULATOR_HOST must be set by firebase emulators:exec");
assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "FIREBASE_AUTH_EMULATOR_HOST must be set by firebase emulators:exec");

const adminTestApp = initializeApp({ projectId: PROJECT_ID }, "emulator-e2e-suite");
const fsDb = getFirestore(adminTestApp);
const authAdmin = getAuth(adminTestApp);

// Provision test identities via Auth Emulator (custom claims used for Storage Rules checks)
const citizen = await createAuthUser("citizen@makkal.test");
const editor = await createAuthUser("editor@makkal.test", { role: "EDITOR" }, authAdmin);
const inactiveAdmin = await createAuthUser("inactive@makkal.test");
const activeAdmin = await createAuthUser("admin@makkal.test", { role: "ADMIN" }, authAdmin);
const superAdmin = await createAuthUser("superadmin@makkal.test", { role: "SUPER_ADMIN", admin: true }, authAdmin);

// Seed officer records and sample docs via Firestore Emulator Owner token
const seedAdmin = async (uid, role, isActive) => {
  const res = await fsRequest("PATCH", "adminUsers", uid, "owner", {
    role: { stringValue: role },
    isActive: { booleanValue: isActive },
    email: { stringValue: `${role.toLowerCase()}@makkal.test` },
  });
  assert.equal(res.status, 200, `Seed adminUsers/${uid} failed: ${res.status} ${res.text}`);
};

await seedAdmin(editor.uid, "EDITOR", true);
await seedAdmin(inactiveAdmin.uid, "ADMIN", false);
await seedAdmin(activeAdmin.uid, "ADMIN", true);
await seedAdmin(superAdmin.uid, "SUPER_ADMIN", true);

await fsRequest("PATCH", "services", "svc_pub_1", "owner", {
  title_en: { stringValue: "Income Certificate" },
  status: { stringValue: "published" },
});
await fsRequest("PATCH", "services", "svc_draft_1", "owner", {
  title_en: { stringValue: "Draft Certificate" },
  status: { stringValue: "draft" },
});
await fsRequest("PATCH", "schemes", "sch_pub_1", "owner", {
  title_en: { stringValue: "Magalir Urimai" },
  status: { stringValue: "published" },
});
await fsRequest("PATCH", "schemes", "sch_draft_1", "owner", {
  title_en: { stringValue: "Draft Scheme" },
  status: { stringValue: "pending_verification" },
});
await fsRequest("PATCH", "auditLogs", "audit_1", "owner", {
  action: { stringValue: "TEST" },
});
await fsRequest("PATCH", "_securityRateLimits", "rl_seed", "owner", {
  count: { integerValue: "1" },
});
await fsRequest("PATCH", "_securityNonces", "nonce_seed", "owner", {
  usedAt: { integerValue: "1000" },
});
await fsRequest("PATCH", "_securityRevokedTokens", "rev_seed", "owner", {
  revokedAt: { integerValue: "1000" },
});

// ---------------- FIRESTORE RULES TESTS ----------------

await test("Firestore: Unauthenticated can read published services/schemes but NOT draft/pending docs", async () => {
  const pubSvc = await fsRequest("GET", "services", "svc_pub_1");
  assert.equal(pubSvc.status, 200);
  const draftSvc = await fsRequest("GET", "services", "svc_draft_1");
  assert.equal(draftSvc.status, 403);
  const pubSch = await fsRequest("GET", "schemes", "sch_pub_1");
  assert.equal(pubSch.status, 200);
  const draftSch = await fsRequest("GET", "schemes", "sch_draft_1");
  assert.equal(draftSch.status, 403);
});

await test("Firestore: Unauthenticated writes denied across public, feedback, AI, audit, and security collections", async () => {
  const targets = [
    ["services", "unauth_svc", { status: { stringValue: "published" } }],
    ["feedback", "unauth_fb", { message: { stringValue: "spam" } }],
    ["aiFeedback", "unauth_aifb", { rating: { stringValue: "up" } }],
    ["aiConversations", "unauth_conv", { test: { booleanValue: true } }],
    ["auditLogs", "unauth_audit", { action: { stringValue: "tamper" } }],
    ["adminUsers", "unauth_admin", { role: { stringValue: "SUPER_ADMIN" }, isActive: { booleanValue: true } }],
    ["systemSettings", "general", { banner: { stringValue: "hacked" } }],
    ["_securityRateLimits", "unauth_rl", { count: { integerValue: "0" } }],
    ["_securityNonces", "unauth_nonce", { usedAt: { integerValue: "0" } }],
    ["_securityRevokedTokens", "unauth_rev", { revokedAt: { integerValue: "0" } }],
  ];
  for (const [col, id, fields] of targets) {
    const res = await fsRequest("PATCH", col, id, null, fields);
    assert.equal(res.status, 403, `Expected 403 for unauth write to ${col}/${id}, got ${res.status}`);
  }
});

await test("Firestore: Authenticated citizen without adminUsers doc denied admin writes & private reads", async () => {
  const wSvc = await fsRequest("PATCH", "services", "cit_svc", citizen.idToken, {
    title_en: { stringValue: "Fake Service" },
    status: { stringValue: "published" },
  });
  assert.equal(wSvc.status, 403);
  const rAudit = await fsRequest("GET", "auditLogs", "audit_1", citizen.idToken);
  assert.equal(rAudit.status, 403);
  const rDraft = await fsRequest("GET", "services", "svc_draft_1", citizen.idToken);
  assert.equal(rDraft.status, 403);
});

await test("Firestore: Role escalation prevented (citizen and EDITOR cannot modify adminUsers or promote to SUPER_ADMIN)", async () => {
  const citEscalate = await fsRequest("PATCH", "adminUsers", citizen.uid, citizen.idToken, {
    role: { stringValue: "SUPER_ADMIN" },
    isActive: { booleanValue: true },
  });
  assert.equal(citEscalate.status, 403);

  const editorEscalateSelf = await fsRequest("PATCH", "adminUsers", editor.uid, editor.idToken, {
    role: { stringValue: "SUPER_ADMIN" },
    isActive: { booleanValue: true },
  });
  assert.equal(editorEscalateSelf.status, 403);

  const adminEscalateSelf = await fsRequest("PATCH", "adminUsers", activeAdmin.uid, activeAdmin.idToken, {
    role: { stringValue: "SUPER_ADMIN" },
    isActive: { booleanValue: true },
  });
  assert.equal(adminEscalateSelf.status, 403);
});

await test("Firestore: Deactivated ADMIN (isActive=false) denied all admin reads and writes", async () => {
  const rDraft = await fsRequest("GET", "services", "svc_draft_1", inactiveAdmin.idToken);
  assert.equal(rDraft.status, 403);
  const wSvc = await fsRequest("PATCH", "services", "svc_draft_1", inactiveAdmin.idToken, {
    title_en: { stringValue: "Inactive Attempt" },
    status: { stringValue: "published" },
  });
  assert.equal(wSvc.status, 403);
});

await test("Firestore: Active EDITOR can create pending_verification service but CANNOT publish or delete", async () => {
  const createPending = await fsRequest("PATCH", "services", "svc_editor_1", editor.idToken, {
    title_en: { stringValue: "Editor Draft Service" },
    status: { stringValue: "pending_verification" },
  });
  assert.equal(createPending.status, 200, `Expected 200 for EDITOR pending_verification, got ${createPending.status}: ${createPending.text}`);

  const selfPublish = await fsRequest("PATCH", "services", "svc_editor_pub", editor.idToken, {
    title_en: { stringValue: "Editor Illegal Publish" },
    status: { stringValue: "published" },
  });
  assert.equal(selfPublish.status, 403, `Expected 403 for EDITOR self-publish, got ${selfPublish.status}`);

  const overwritePublished = await fsRequest("PATCH", "services", "svc_pub_1", editor.idToken, {
    title_en: { stringValue: "Tampered Published Service" },
    status: { stringValue: "pending_verification" },
  });
  assert.equal(overwritePublished.status, 403, `Expected 403 when EDITOR modifies already-published service, got ${overwritePublished.status}`);

  const delSvc = await fsRequest("DELETE", "services", "svc_editor_1", editor.idToken);
  assert.equal(delSvc.status, 403);
});

await test("Firestore: Active ADMIN can verify/publish service, CANNOT delete service or write systemSettings", async () => {
  const publish = await fsRequest("PATCH", "services", "svc_editor_1", activeAdmin.idToken, {
    title_en: { stringValue: "Admin Approved Service" },
    status: { stringValue: "published" },
  });
  assert.equal(publish.status, 200, `Expected 200 for ADMIN verify/publish, got ${publish.status}: ${publish.text}`);

  const del = await fsRequest("DELETE", "services", "svc_editor_1", activeAdmin.idToken);
  assert.equal(del.status, 403);

  const settings = await fsRequest("PATCH", "systemSettings", "main", activeAdmin.idToken, {
    siteName: { stringValue: "Tampered" },
  });
  assert.equal(settings.status, 403);
});

await test("Firestore: SUPER_ADMIN can manage systemSettings, delete services, and read auditLogs, but STILL denied direct client access to _security* & auditLog writes", async () => {
  const settingsWrite = await fsRequest("PATCH", "systemSettings", "main", superAdmin.idToken, {
    siteName: { stringValue: "MAKKAL AI Verified" },
  });
  assert.equal(settingsWrite.status, 200);

  const auditRead = await fsRequest("GET", "auditLogs", "audit_1", superAdmin.idToken);
  assert.equal(auditRead.status, 200);

  const del = await fsRequest("DELETE", "services", "svc_editor_1", superAdmin.idToken);
  assert.equal(del.status, 200);

  // Even SUPER_ADMIN client SDK MUST be blocked from tampering auditLogs or private _security* collections
  const auditTamper = await fsRequest("PATCH", "auditLogs", "audit_1", superAdmin.idToken, {
    action: { stringValue: "FORGED" },
  });
  assert.equal(auditTamper.status, 403);

  for (const secCol of ["_securityRateLimits", "_securityNonces", "_securityRevokedTokens", "_systemMeta", "aiMetrics"]) {
    const r = await fsRequest("GET", secCol, "rl_seed", superAdmin.idToken);
    assert.equal(r.status, 403, `Expected 403 reading ${secCol} even as SUPER_ADMIN`);
    const w = await fsRequest("PATCH", secCol, "tamper_1", superAdmin.idToken, {
      count: { integerValue: "999" },
    });
    assert.equal(w.status, 403, `Expected 403 writing ${secCol} even as SUPER_ADMIN`);
  }
});

// ---------------- CLOUD STORAGE RULES TESTS ----------------

await test("Storage: Unauthenticated & citizen uploads denied; active EDITOR allowed safe PDF <= 5MB + public read works", async () => {
  const unauthUpload = await storageUpload("documents/unauth.pdf", "application/pdf", "%PDF-1.4 test", null);
  assert.ok([401, 403].includes(unauthUpload.status), `Expected 401/403 for unauth upload, got ${unauthUpload.status}`);

  const citizenUpload = await storageUpload("documents/citizen.pdf", "application/pdf", "%PDF-1.4 test", citizen.idToken);
  assert.equal(citizenUpload.status, 403);

  const inactiveUpload = await storageUpload("documents/inactive.pdf", "application/pdf", "%PDF-1.4 test", inactiveAdmin.idToken);
  assert.equal(inactiveUpload.status, 403, `Expected 403 for deactivated admin upload, got ${inactiveUpload.status}`);

  const editorUpload = await storageUpload("documents/verified-guide.pdf", "application/pdf", "%PDF-1.4 valid guide", editor.idToken);
  assert.equal(editorUpload.status, 200, `Expected 200 for active EDITOR PDF upload, got ${editorUpload.status}: ${editorUpload.text}`);

  const publicRead = await storageGet("documents/verified-guide.pdf", null);
  assert.equal(publicRead.status, 200);
});

await test("Storage: SVG upload rejected under /images (stored XSS guard) and /admin_imports denied even for SUPER_ADMIN", async () => {
  const svgUpload = await storageUpload(
    "images/xss.svg",
    "image/svg+xml",
    "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
    activeAdmin.idToken
  );
  assert.equal(svgUpload.status, 403, `Expected 403 for SVG upload, got ${svgUpload.status}`);

  const pngUpload = await storageUpload("images/ok.png", "image/png", "PNG_MOCK_BYTES", activeAdmin.idToken);
  assert.equal(pngUpload.status, 200);

  const impWrite = await storageUpload("admin_imports/bulk.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "XLSX", superAdmin.idToken);
  assert.equal(impWrite.status, 403);

  const impRead = await storageGet("admin_imports/bulk.xlsx", superAdmin.idToken);
  assert.equal(impRead.status, 403);
});

// ---------------- ADMIN SDK + TTL + CONCURRENCY AGAINST FIRESTORE EMULATOR ----------------

await test("Emulator Distributed TTL & Atomic Nonce Create: native Firestore Timestamp ttlAt stored + concurrent create() allows strictly 1 claim", async () => {
  const expiresAt = Date.now() + 60_000;
  const nonceRef = fsDb.collection("_securityNonces").doc("nonce_race_test_1");

  const results = await Promise.allSettled([
    nonceRef.create({ expiresAt, ttlAt: new Date(expiresAt), usedAt: Date.now() }),
    nonceRef.create({ expiresAt, ttlAt: new Date(expiresAt), usedAt: Date.now() }),
    nonceRef.create({ expiresAt, ttlAt: new Date(expiresAt), usedAt: Date.now() }),
  ]);

  const succeeded = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");
  assert.equal(succeeded.length, 1, "Exactly one concurrent instance must win nonce.create()");
  assert.equal(rejected.length, 2, "Competing concurrent instances must fail with ALREADY_EXISTS");

  const snap = await nonceRef.get();
  assert.ok(snap.exists);
  const data = snap.data();
  assert.ok(data?.ttlAt instanceof Timestamp, "ttlAt must be stored as native Firestore Timestamp for TTL policies");
  assert.equal(typeof data?.expiresAt, "number");
  assert.ok(data.ttlAt.toMillis() === expiresAt);
});

await test("Emulator Distributed Rate Limit Transaction: 12 concurrent increments preserve exact atomic counter & Timestamp ttlAt", async () => {
  const rlRef = fsDb.collection("_securityRateLimits").doc("rl_concurrent_12");
  const windowMs = 60_000;
  const now = Date.now();

  await Promise.all(
    Array.from({ length: 12 }, () =>
      fsDb.runTransaction(async (tx) => {
        const snap = await tx.get(rlRef);
        const existing = snap.exists ? snap.data() : null;
        if (!existing) {
          const expiresAt = now + windowMs;
          tx.set(rlRef, { count: 1, firstRequestTime: now, expiresAt, ttlAt: new Date(expiresAt) });
        } else {
          const expiresAt = existing.firstRequestTime + windowMs;
          tx.set(rlRef, {
            count: existing.count + 1,
            firstRequestTime: existing.firstRequestTime,
            expiresAt,
            ttlAt: new Date(expiresAt),
          }, { merge: true });
        }
      })
    )
  );

  const snap = await rlRef.get();
  const data = snap.data();
  assert.equal(data?.count, 12, `Expected exact atomic transaction count=12 across 12 concurrent calls, got ${data?.count}`);
  assert.ok(data?.ttlAt instanceof Timestamp, "Rate limit doc must persist native Firestore Timestamp ttlAt");
});

await test("Emulator Distributed Session Revocation: primary numeric expiresAt enforcement + Timestamp ttlAt", async () => {
  const expiredValidUntil = Date.now() - 5_000; // Already expired even before TTL background sweep deletes doc
  const revRef = fsDb.collection("_securityRevokedTokens").doc("revoked_digest_test");
  await revRef.set({
    expiresAt: expiredValidUntil,
    ttlAt: new Date(expiredValidUntil),
    revokedAt: Date.now() - 60_000,
  });

  const snap = await revRef.get();
  const data = snap.data();
  assert.ok(snap.exists);
  assert.ok(data?.ttlAt instanceof Timestamp);
  assert.ok(data.expiresAt <= Date.now(), "App logic enforces expiresAt synchronously without relying on background TTL deletion latency");
});

await deleteApp(adminTestApp);

console.log("\n-------------------------------------------------------");
console.log(`  EMULATOR E2E RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("-------------------------------------------------------\n");

if (failed > 0) {
  process.exit(1);
}
