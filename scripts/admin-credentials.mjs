/**
 * MAKKAL AI - Administrator Credential Verification & Rotation Utility
 *
 * Usage:
 *   Verify candidate credentials against .env.local:
 *     node scripts/admin-credentials.mjs verify <email> <password>
 *
 *   Generate or update admin credentials in .env.local (preserving or creating SESSION_SECRET):
 *     node scripts/admin-credentials.mjs set <email> <new-password>
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  computeEmailHmac,
  hashPassword,
  validatePasswordStrength,
  verifyEmailHmac,
  verifyPassword,
} from "../src/lib/security/password.ts";

const envPath = path.resolve(process.cwd(), ".env.local");

function loadEnvMap(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const map = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) {
      map[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
  return map;
}

function upsertEnvKeys(filePath, updates) {
  const raw = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const lines = raw.split(/\r?\n/);
  const keys = new Set(Object.keys(updates));
  const filtered = lines.filter((line) => {
    const m = line.match(/^([A-Z0-9_]+)=/);
    return !(m && keys.has(m[1]));
  });
  while (filtered.length > 0 && filtered[filtered.length - 1] === "") {
    filtered.pop();
  }
  for (const [k, v] of Object.entries(updates)) {
    filtered.push(`${k}=${v}`);
  }
  fs.writeFileSync(filePath, filtered.join("\n") + "\n", "utf8");
}

const [, , mode, emailArg, passwordArg] = process.argv;

if (!mode || !emailArg || !passwordArg || !["verify", "set"].includes(mode)) {
  console.log("Usage:");
  console.log("  npx tsx scripts/admin-credentials.mjs verify <email> <password>");
  console.log("  npx tsx scripts/admin-credentials.mjs set <email> <new-password>");
  process.exit(1);
}

const env = loadEnvMap(envPath);
const normalizedEmail = emailArg.toLowerCase().trim();

if (mode === "verify") {
  const secret = env.SESSION_SECRET || "";
  const expectedEmailHmac = env.ADMIN_AUTH_EMAIL_HMAC || "";
  const expectedPasswordHash = env.ADMIN_AUTH_PASSWORD_HASH || "";

  if (!secret || !expectedEmailHmac || !expectedPasswordHash) {
    console.error("Missing SESSION_SECRET, ADMIN_AUTH_EMAIL_HMAC, or ADMIN_AUTH_PASSWORD_HASH in .env.local");
    process.exit(1);
  }

  const emailOk = verifyEmailHmac(normalizedEmail, expectedEmailHmac, secret);
  const passwordOk = verifyPassword(passwordArg, expectedPasswordHash);

  console.log("Email match   :", emailOk ? "PASS" : "FAIL");
  console.log("Password match:", passwordOk ? "PASS" : "FAIL");
  process.exit(emailOk && passwordOk ? 0 : 1);
}

if (mode === "set") {
  const check = validatePasswordStrength(passwordArg);
  if (!check.valid) {
    console.error("Password does not meet security policy:");
    for (const err of check.errors) console.error(" -", err);
    process.exit(1);
  }

  const sessionSecret =
    env.SESSION_SECRET && env.SESSION_SECRET.length >= 32
      ? env.SESSION_SECRET
      : crypto.randomBytes(32).toString("hex");
  const challengeSecret =
    env.CHALLENGE_SECRET && env.CHALLENGE_SECRET.length >= 32
      ? env.CHALLENGE_SECRET
      : crypto.randomBytes(32).toString("hex");

  const emailHmac = computeEmailHmac(normalizedEmail, sessionSecret);
  const passwordHash = hashPassword(passwordArg);

  upsertEnvKeys(envPath, {
    SESSION_SECRET: sessionSecret,
    CHALLENGE_SECRET: challengeSecret,
    ADMIN_AUTH_EMAIL_HMAC: emailHmac,
    ADMIN_AUTH_PASSWORD_HASH: passwordHash,
  });

  console.log(`Updated .env.local for admin email: ${normalizedEmail}`);
  console.log("Generated new ADMIN_AUTH_EMAIL_HMAC and scrypt ADMIN_AUTH_PASSWORD_HASH.");
  console.log("\nTo sync these exact credentials to Vercel Production, run:");
  console.log("  vercel env rm ADMIN_AUTH_EMAIL_HMAC production --scope sais-labs --project makkal-ai");
  console.log("  vercel env add ADMIN_AUTH_EMAIL_HMAC production --scope sais-labs --project makkal-ai");
  console.log("  vercel env rm ADMIN_AUTH_PASSWORD_HASH production --scope sais-labs --project makkal-ai");
  console.log("  vercel env add ADMIN_AUTH_PASSWORD_HASH production --scope sais-labs --project makkal-ai");
  console.log("  vercel --prod --scope sais-labs");
}
