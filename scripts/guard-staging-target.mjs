/**
 * MAKKAL AI – Staging Target & Secret Safety Guardrail
 * Run before ANY staging CLI deploy, TTL activation, or verification command.
 * Refuses to proceed (`exit 2`) if any production project ID, production domain,
 * or unsafe production flag is detected.
 *
 * Usage:
 *   STAGING_FIREBASE_PROJECT_ID=makkal-ai-staging STAGING_BASE_URL=https://makkal-ai-staging.vercel.app npx tsx scripts/guard-staging-target.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PRODUCTION_FIREBASE_PROJECT = "makkal-ai-12651";
const PRODUCTION_DOMAINS = ["makkal-ai.vercel.app", "www.makkal-ai.vercel.app"];

export function validateStagingTarget(
  env = process.env,
  { allowStrictAppCheck = false, rootDir = process.cwd() } = {}
) {
  const errors = [];
  const warnings = [];

  // 1. Reject production Vercel environment context
  if ((env.VERCEL_ENV || "").toLowerCase() === "production") {
    errors.push("VERCEL_ENV=production detected. Staging commands MUST NOT run against Production.");
  }

  // 2. Validate target Firebase project separation
  const firebaseTargets = [
    env.STAGING_FIREBASE_PROJECT_ID,
    env.FIREBASE_PROJECT_ID,
    env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    env.GCLOUD_PROJECT,
  ].filter(Boolean);

  if (!env.STAGING_FIREBASE_PROJECT_ID?.trim()) {
    errors.push("STAGING_FIREBASE_PROJECT_ID must be explicitly set to a dedicated non-production project.");
  }

  for (const pid of firebaseTargets) {
    if (String(pid).trim() === PRODUCTION_FIREBASE_PROJECT) {
      errors.push(`Production Firebase project '${PRODUCTION_FIREBASE_PROJECT}' detected in target env!`);
    }
  }

  // Check .firebaserc if present in repo
  const firebaseRcPath = path.join(rootDir, ".firebaserc");
  if (fs.existsSync(firebaseRcPath)) {
    try {
      const rc = JSON.parse(fs.readFileSync(firebaseRcPath, "utf8"));
      const defaultProj = rc?.projects?.default;
      const stagingProj = rc?.projects?.staging;
      if (!stagingProj || stagingProj === PRODUCTION_FIREBASE_PROJECT) {
        errors.push(".firebaserc exists without an isolated projects.staging target.");
      }
      if (defaultProj === PRODUCTION_FIREBASE_PROJECT) {
        warnings.push(".firebaserc projects.default points to production; always pass --project explicitly.");
      }
    } catch {
      errors.push(".firebaserc exists but is invalid JSON.");
    }
  }

  // Check .vercel/project.json if linked locally
  const vercelProjPath = path.join(rootDir, ".vercel/project.json");
  if (fs.existsSync(vercelProjPath)) {
    try {
      const vp = JSON.parse(fs.readFileSync(vercelProjPath, "utf8"));
      if (vp?.projectName && !String(vp.projectName).toLowerCase().includes("staging")) {
        errors.push(`Local .vercel/project.json links to non-staging project '${vp.projectName}'.`);
      }
    } catch {
      errors.push(".vercel/project.json exists but is unreadable.");
    }
  }

  // 3. Reject production domains in URL vars
  for (const envName of ["STAGING_BASE_URL", "NEXT_PUBLIC_SITE_URL"]) {
    const val = (env[envName] || "").toLowerCase();
    if (val && PRODUCTION_DOMAINS.some((d) => val.includes(d))) {
      errors.push(`${envName} references production domain (${val}).`);
    }
  }

  // 4. App Check initial safety gate
  if (!allowStrictAppCheck && env.APP_CHECK_ENFORCED === "true") {
    errors.push("APP_CHECK_ENFORCED=true detected prior to staging telemetry verification. Keep false initially.");
  }

  // 5. Secret & Gitignore hygiene verification
  const gitignorePath = path.join(rootDir, ".gitignore");
  if (fs.existsSync(gitignorePath)) {
    const gitignore = fs.readFileSync(gitignorePath, "utf8");
    for (const pat of [".env.staging", ".env.staging.local", ".vercel/", "*serviceAccount*.json", "*.pem"]) {
      if (!gitignore.includes(pat)) {
        errors.push(`.gitignore missing required exclusion pattern: ${pat}`);
      }
    }
  }

  const templatePath = path.join(rootDir, ".env.staging.example");
  if (fs.existsSync(templatePath)) {
    const activeLines = fs
      .readFileSync(templatePath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.trim().startsWith("#"))
      .join("\n");
    if (activeLines.includes(PRODUCTION_FIREBASE_PROJECT) || activeLines.includes("makkal-ai.vercel.app")) {
      errors.push(".env.staging.example contains a production identifier in active configuration.");
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const allowStrictAppCheck = process.argv.includes("--post-telemetry-verified");
  const result = validateStagingTarget(process.env, { allowStrictAppCheck });
  for (const w of result.warnings) console.warn(`  [WARN] ${w}`);
  if (!result.valid) {
    console.error("\n[GUARDRAIL BLOCKED] Unsafe staging target or configuration:\n");
    for (const e of result.errors) console.error(`  - ${e}`);
    console.error("");
    process.exit(2);
  }
  console.log(
    `[GUARDRAIL PASS] Isolated Staging target verified (${process.env.STAGING_FIREBASE_PROJECT_ID}), APP_CHECK_ENFORCED=${process.env.APP_CHECK_ENFORCED || "false"}.`
  );
}
