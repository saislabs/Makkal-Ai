/**
 * MAKKAL AI - Cryptographic Human Verification Challenge (Anti-Brute-Force)
 * Generates single-use, HMAC-SHA256 signed visual challenges rendered as SVG data URIs.
 * Stops automated credential stuffing and password cracking attempts on the Admin Portal.
 */

import crypto from "node:crypto";
import {
  getActiveAdminDb,
  tripDevFirestoreBreaker,
  withDevFirestoreTimeout,
} from "@/lib/repositories/firestore-helpers";

const NONCE_COLLECTION = "_securityNonces";

const globalForChallenge = globalThis as unknown as {
  __makkalDevChallengeSecret?: string;
  __makkalUsedChallengeNonces?: Map<string, number>;
};

function getChallengeSecret(): string {
  const envSecret = (process.env.CHALLENGE_SECRET || process.env.SESSION_SECRET)
    ?.trim()
    .replace(/^["']|["']$/g, "");
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SECURITY_CONFIGURATION_ERROR: CHALLENGE_SECRET or SESSION_SECRET must be set in production."
    );
  }
  if (!globalForChallenge.__makkalDevChallengeSecret) {
    globalForChallenge.__makkalDevChallengeSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForChallenge.__makkalDevChallengeSecret;
}

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CHAR_SET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes ambiguous 0/O, 1/I/L

// Single-use nonce store to prevent CAPTCHA token replay attacks
const usedNonces =
  globalForChallenge.__makkalUsedChallengeNonces ??
  (globalForChallenge.__makkalUsedChallengeNonces = new Map<string, number>());

function pruneExpiredNonces(now: number): void {
  if (usedNonces.size < 500) return;
  usedNonces.forEach((exp, nonce) => {
    if (exp <= now) {
      usedNonces.delete(nonce);
    }
  });
}

function randomInt(min: number, max: number): number {
  return crypto.randomInt(min, max + 1);
}

function generateSecurityCode(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CHAR_SET[crypto.randomInt(0, CHAR_SET.length)];
  }
  return code;
}

function hashChallengeAnswer(nonce: string, answer: string): string {
  return crypto
    .createHmac("sha256", getChallengeSecret())
    .update(`${nonce}:${answer.trim().toUpperCase()}`)
    .digest("hex");
}

function renderChallengeSvg(code: string): string {
  const width = 220;
  const height = 58;
  const palette = ["#102A56", "#1E3A8A", "#0F172A", "#B45309", "#1D4ED8"];

  const noiseDots = Array.from({ length: 24 }, () => {
    const cx = randomInt(8, width - 8);
    const cy = randomInt(6, height - 6);
    const r = (randomInt(8, 18) / 10).toFixed(1);
    const opacity = (randomInt(20, 45) / 100).toFixed(2);
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#64748B" opacity="${opacity}" />`;
  }).join("");

  const interferenceCurves = Array.from({ length: 3 }, (_, idx) => {
    const y1 = randomInt(10, height - 10);
    const y2 = randomInt(8, height - 8);
    const cy1 = randomInt(4, height - 4);
    const cy2 = randomInt(4, height - 4);
    const stroke = idx === 1 ? "#F59E0B" : "#94A3B8";
    const opacity = idx === 1 ? "0.45" : "0.5";
    return `<path d="M 4 ${y1} C 75 ${cy1}, 145 ${cy2}, ${width - 4} ${y2}" stroke="${stroke}" stroke-width="1.4" fill="none" opacity="${opacity}" />`;
  }).join("");

  const charElements = code
    .split("")
    .map((char, i) => {
      const x = 22 + i * 31 + randomInt(-3, 3);
      const y = 38 + randomInt(-4, 5);
      const rotate = randomInt(-15, 15);
      const fontSize = randomInt(23, 27);
      const color = palette[randomInt(0, palette.length - 1)];
      return `<text x="${x}" y="${y}" font-family="'Courier New', ui-monospace, monospace" font-weight="800" font-size="${fontSize}" fill="${color}" transform="rotate(${rotate} ${x} ${y})" letter-spacing="1">${char}</text>`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="100%" stop-color="#EFF6FF"/>
    </linearGradient>
    <pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#CBD5E1" stroke-width="0.6" opacity="0.45"/>
    </pattern>
  </defs>
  <rect width="${width}" height="${height}" rx="10" fill="url(#bg)"/>
  <rect width="${width}" height="${height}" rx="10" fill="url(#grid)"/>
  ${noiseDots}
  ${interferenceCurves}
  ${charElements}
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf-8").toString("base64")}`;
}

export interface ChallengePayload {
  nonce: string;
  answerHash: string;
  expiresAt: number;
}

export interface IssuedHumanChallenge {
  challengeToken: string;
  imageDataUrl: string;
  expiresAt: number;
}

export function signChallengePayload(payload: ChallengePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getChallengeSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

/**
 * Issues a new visual human verification challenge with a signed single-use token.
 */
export function createHumanChallenge(overrideCode?: string): IssuedHumanChallenge {
  const code = (overrideCode || generateSecurityCode(6)).toUpperCase();
  const nonce = crypto.randomUUID();
  const expiresAt = Date.now() + CHALLENGE_TTL_MS;
  const answerHash = hashChallengeAnswer(nonce, code);

  const challengeToken = signChallengePayload({
    nonce,
    answerHash,
    expiresAt,
  });

  return {
    challengeToken,
    imageDataUrl: renderChallengeSvg(code),
    expiresAt,
  };
}

export interface ChallengeVerificationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Verifies a signed human challenge token and answer, consuming the nonce atomically across instances.
 */
export async function verifyHumanChallenge(
  token: string,
  userAnswer: string
): Promise<ChallengeVerificationResult> {
  if (!token || typeof token !== "string" || !userAnswer || typeof userAnswer !== "string") {
    return { valid: false, reason: "Human verification code is required." };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Invalid verification token." };
  }

  const [encodedPayload, signature] = parts;
  let secret: string;
  try {
    secret = getChallengeSecret();
  } catch {
    return { valid: false, reason: "Verification service is not configured." };
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);

  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return { valid: false, reason: "Verification challenge signature mismatch." };
  }

  let payload: ChallengePayload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
  } catch {
    return { valid: false, reason: "Malformed verification challenge." };
  }

  const now = Date.now();
  pruneExpiredNonces(now);

  if (!payload.nonce || !payload.answerHash || !payload.expiresAt) {
    return { valid: false, reason: "Incomplete verification challenge." };
  }

  if (payload.expiresAt < now) {
    return { valid: false, reason: "Verification code expired. Please refresh and try again." };
  }

  if (usedNonces.has(payload.nonce)) {
    return { valid: false, reason: "Verification code already used. Please refresh." };
  }

  // Burn nonce atomically in Firestore (`create()` fails with ALREADY_EXISTS if any instance claimed it)
  const activeDb = getActiveAdminDb();
  if (activeDb) {
    try {
      await withDevFirestoreTimeout(
        activeDb.collection(NONCE_COLLECTION).doc(payload.nonce).create({
          expiresAt: payload.expiresAt,
          ttlAt: new Date(payload.expiresAt),
          usedAt: now,
        }),
        "challenge.verifyHumanChallenge"
      );
    } catch (err: any) {
      const code = err?.code;
      const msg = String(err?.message || "");
      if (code === 6 || msg.includes("ALREADY_EXISTS")) {
        usedNonces.set(payload.nonce, payload.expiresAt);
        return { valid: false, reason: "Verification code already used. Please refresh." };
      }
      tripDevFirestoreBreaker("challenge.verifyHumanChallenge", err);
      if (process.env.NODE_ENV === "production") {
        return { valid: false, reason: "Verification store unavailable. Please try again." };
      }
    }
  }

  usedNonces.set(payload.nonce, payload.expiresAt);

  const candidateHash = hashChallengeAnswer(payload.nonce, userAnswer);
  const candBuf = Buffer.from(candidateHash, "hex");
  const ansBuf = Buffer.from(payload.answerHash, "hex");

  if (candBuf.length !== ansBuf.length || !crypto.timingSafeEqual(candBuf, ansBuf)) {
    return { valid: false, reason: "Incorrect human verification code. Please try again." };
  }

  return { valid: true };
}
