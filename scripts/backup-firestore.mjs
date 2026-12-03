/**
 * MAKKAL AI – Firestore / Emulator Catalog Backup & Recovery Utility
 *
 * Exports and restores core public catalog & metadata collections (`services`, `schemes`,
 * `categories`, `departments`, `documents`, `knowledgeBase`, `governmentSources`, `systemSettings`).
 * Never touches `_security*` ephemeral replay/rate-limit stores or private citizen sessions.
 *
 * Usage:
 *   node scripts/backup-firestore.mjs export --out backups/snapshot.json
 *   node scripts/backup-firestore.mjs restore --in backups/snapshot.json --dry-run
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const CATALOG_COLLECTIONS = [
  "services",
  "schemes",
  "categories",
  "departments",
  "documents",
  "knowledgeBase",
  "governmentSources",
  "systemSettings",
];

function initDb() {
  if (getApps().length > 0) return getFirestore(getApps()[0]);

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "makkal-ai-staging-local";

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    const app = initializeApp({ projectId });
    const db = getFirestore(app);
    db.settings({ ignoreUndefinedProperties: true });
    return db;
  }

  const keyJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (keyJson) {
    const parsed = JSON.parse(keyJson.trim().startsWith("{") ? keyJson : Buffer.from(keyJson, "base64").toString("utf8"));
    const app = initializeApp({ credential: cert(parsed), projectId: parsed.project_id || projectId });
    const db = getFirestore(app);
    db.settings({ ignoreUndefinedProperties: true });
    return db;
  }

  throw new Error("Neither FIRESTORE_EMULATOR_HOST nor FIREBASE_SERVICE_ACCOUNT_KEY is configured.");
}

async function runExport(outPath) {
  const db = initDb();
  const collections = {};
  const counts = {};

  for (const col of CATALOG_COLLECTIONS) {
    const snap = await db.collection(col).get();
    collections[col] = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    counts[col] = collections[col].length;
  }

  const checksumSha256 = crypto
    .createHash("sha256")
    .update(JSON.stringify(collections))
    .digest("hex");

  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    projectId: process.env.FIREBASE_PROJECT_ID || "makkal-ai-staging-local",
    checksumSha256,
    counts,
    collections,
  };

  const resolved = path.resolve(outPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, JSON.stringify(payload, null, 2), "utf8");
  console.log(`[Backup] Snapshot saved to ${resolved}:`, counts, `(sha256:${checksumSha256.slice(0, 12)}...)`);
}

async function runRestore(inPath, dryRun) {
  const raw = fs.readFileSync(path.resolve(inPath), "utf8");
  const snapshot = JSON.parse(raw);
  if (snapshot.version !== 1 || !snapshot.collections) {
    throw new Error("Invalid backup snapshot format.");
  }

  if (snapshot.checksumSha256) {
    const computed = crypto
      .createHash("sha256")
      .update(JSON.stringify(snapshot.collections))
      .digest("hex");
    if (computed !== snapshot.checksumSha256) {
      throw new Error("Backup snapshot SHA-256 checksum mismatch (corrupted or tampered file).");
    }
  }

  const summary = {};
  for (const col of CATALOG_COLLECTIONS) {
    const docs = snapshot.collections[col];
    if (Array.isArray(docs)) {
      summary[col] = docs.length;
    }
  }

  if (dryRun) {
    console.log("[Backup] Dry-run validation passed:", summary);
    return;
  }

  const db = initDb();
  let written = 0;
  for (const col of CATALOG_COLLECTIONS) {
    const docs = snapshot.collections[col];
    if (!Array.isArray(docs) || docs.length === 0) continue;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = db.batch();
      for (const item of docs.slice(i, i + 400)) {
        if (!item.id) continue;
        batch.set(db.collection(col).doc(String(item.id)), item, { merge: true });
        written += 1;
      }
      await batch.commit();
    }
  }
  console.log(`[Backup] Restored ${written} documents cleanly.`, summary);
}

const [cmd, ...rest] = process.argv.slice(2);
const outIdx = rest.indexOf("--out");
const inIdx = rest.indexOf("--in");
const dryRun = rest.includes("--dry-run");

if (cmd === "export") {
  const target = outIdx !== -1 ? rest[outIdx + 1] : `backups/makkal-ai-${Date.now()}.json`;
  await runExport(target);
} else if (cmd === "restore") {
  if (inIdx === -1 || !rest[inIdx + 1]) {
    throw new Error("Missing --in <snapshot.json> argument");
  }
  await runRestore(rest[inIdx + 1], dryRun);
} else {
  console.log("Usage: node scripts/backup-firestore.mjs <export|restore> [--out <file>] [--in <file>] [--dry-run]");
}
