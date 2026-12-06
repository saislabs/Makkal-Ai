/**
 * MAKKAL AI - RFC 6238 TOTP Multi-Factor Authentication (MFA)
 * Verifies 6-digit time-based one-time passwords from Authenticator apps (Google Authenticator, Authy, 1Password).
 * Activated automatically whenever ADMIN_TOTP_SECRET (Base32) is configured.
 */

import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function decodeBase32(input: string): Buffer | null {
  const cleaned = input.toUpperCase().replace(/[\s=-]/g, "");
  if (!cleaned || cleaned.length < 16) return null;

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpCode(secretBase32: string, stepOffset = 0, nowMs = Date.now()): string | null {
  const key = decodeBase32(secretBase32);
  if (!key) return null;

  const counter = Math.floor(nowMs / 1000 / 30) + stepOffset;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const binary =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);

  return String(binary % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(secretBase32: string, candidate: string, windowSteps = 1): boolean {
  const code = candidate.trim();
  if (!/^\d{6}$/.test(code)) return false;

  const codeBuf = Buffer.from(code, "utf8");
  for (let offset = -windowSteps; offset <= windowSteps; offset++) {
    const expected = generateTotpCode(secretBase32, offset);
    if (!expected) return false;
    const expectedBuf = Buffer.from(expected, "utf8");
    if (codeBuf.length === expectedBuf.length && crypto.timingSafeEqual(codeBuf, expectedBuf)) {
      return true;
    }
  }
  return false;
}
