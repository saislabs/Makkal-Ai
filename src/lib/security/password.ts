/**
 * MAKKAL AI - Cryptographic Credential Verification
 * Uses Node.js native scrypt (memory-hard KDF) with random salt and constant-time comparison.
 * Plaintext admin credentials are never stored in source code or environment files.
 */

import crypto from "node:crypto";

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;
const KEY_LEN = 64;

/**
 * Generates a salted scrypt hash in format: scrypt:<saltHex>:<derivedKeyHex>
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, KEY_LEN, SCRYPT_PARAMS);
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash in constant time.
 * Supports both colon (scrypt:salt:hash) and dollar (scrypt$salt$hash) delimiters.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash || typeof storedHash !== "string") {
    return false;
  }

  const sep = storedHash.includes(":") ? ":" : "$";
  const parts = storedHash.split(sep);
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  try {
    const expectedBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, expectedBuf.length, SCRYPT_PARAMS);

    if (derivedBuf.length !== expectedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Computes an HMAC-SHA256 digest of a normalized email address using a server secret.
 */
export function computeEmailHmac(email: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(email.toLowerCase().trim())
    .digest("hex");
}

/**
 * Verifies an input email against a stored HMAC-SHA256 digest in constant time.
 */
export function verifyEmailHmac(
  email: string,
  expectedHmac: string,
  secret: string
): boolean {
  if (!email || !expectedHmac || !secret) return false;

  try {
    const candidateHex = computeEmailHmac(email, secret);
    const candBuf = Buffer.from(candidateHex, "hex");
    const expBuf = Buffer.from(expectedHmac.trim(), "hex");

    if (candBuf.length !== expBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(candBuf, expBuf);
  } catch {
    return false;
  }
}

/**
 * Enforces strong administrator password complexity for provisioning/rotation.
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (typeof password !== "string" || password.length < 12) {
    errors.push("Password must be at least 12 characters long");
  }
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }
  if (!/\d/.test(password)) {
    errors.push("Password must contain at least one digit");
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }
  return { valid: errors.length === 0, errors };
}
