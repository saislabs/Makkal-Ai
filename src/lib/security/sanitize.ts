/**
 * MAKKAL AI - Sanitization, Formula Injection Defense & PII Scrubbing
 */

/**
 * Strips dangerous HTML tags, unclosed tags, and script/URI schemes iteratively
 * until output stabilizes to prevent nested obfuscation bypasses.
 */
export function sanitizeText(input: any): string {
  if (input === null || input === undefined) return "";
  let str = String(input);
  let prev = "";

  for (let i = 0; i < 4 && str !== prev; i++) {
    prev = str;
    str = str
      .replace(/<script\b[\s\S]*?(?:<\/script>|$)/gi, "")
      .replace(/<iframe\b[\s\S]*?(?:<\/iframe>|$)/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "")
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, "")
      .replace(/<math\b[\s\S]*?<\/math>/gi, "")
      .replace(/<\/?[a-zA-Z!][^\n>]*>?/g, "")
      .replace(/(?:java|vb)script\s*:/gi, "")
      .replace(/data\s*:\s*(?:text\/html|image\/svg\+xml|application\/javascript)/gi, "");
  }

  return str.trim();
}

export function hasFormulaPrefix(value: any): boolean {
  if (value === null || value === undefined) return false;
  const str = String(value).trimStart();
  return ["=", "+", "-", "@", "\t", "\r", "\n"].some((char) => str.startsWith(char));
}

/**
 * Formula Injection (CSV / Excel DDE) Defense:
 * If a cell value begins with =, +, -, @, \t, \r, or \n, prepend a single quote (')
 * so spreadsheet software (Excel, LibreOffice) treats it strictly as literal text.
 */
export function sanitizeCsvCell(value: any): string {
  if (value === null || value === undefined) return "";
  const str = String(value).trim();

  if (hasFormulaPrefix(str)) {
    return `'${str}`;
  }

  return str;
}

/**
 * Formats an exported CSV field with formula-injection neutralization AND RFC-4180 quoting.
 */
export function formatCsvField(value: any): string {
  const safe = sanitizeCsvCell(value);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Serializes JSON-LD safely inside HTML <script type="application/ld+json">
 * by escaping tag-breaking characters so inline </script> injection cannot occur.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Pure hostname/IP syntax guard for private, loopback, link-local, or internal hosts.
 * Browser-safe companion to server-side DNS resolution SSRF checks.
 */
export function isPrivateOrReservedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  // IPv6 private/loopback/link-local/NAT64/Teredo/6to4/multicast/IPv4-mapped
  if (host.includes(":")) {
    if (
      host === "::" ||
      host === "::1" ||
      host.startsWith("fe80:") ||
      host.startsWith("fec0:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("ff") ||
      host.startsWith("64:ff9b:") ||
      host.startsWith("100:") ||
      host.startsWith("2001:") ||
      host.startsWith("2002:") ||
      host.startsWith("::ffff:")
    ) {
      return true;
    }
  }

  // Dotted IPv4 literal check including full special-use IANA ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b, c] = [Number(ipv4Match[1]), Number(ipv4Match[2]), Number(ipv4Match[3])];
    if (a === 10 || a === 127 || a === 0 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 192 && b === 88 && c === 99) return true;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    return false;
  }

  // Obfuscated shorthand, octal, or hex numeric IPv4 literals (e.g., 2130706433, 0x7f000001, 0177.0.0.1, 127.1)
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) {
    return true;
  }
  const dotParts = host.split(".");
  if (
    dotParts.length >= 2 &&
    dotParts.length <= 4 &&
    dotParts.every((p) => /^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(p))
  ) {
    return true;
  }

  return false;
}

/**
 * Validates and sanitizes a URL.
 * Only allows HTTP and HTTPS protocols. Rejects javascript:, data:, and embedded credentials.
 */
export function sanitizeUrl(url: any): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * PII Scrubber & Data Minimization:
 * Automatically redacts Indian Aadhaar numbers, PAN numbers, contacts, OTPs, and passwords.
 */
export function scrubPII(text: string): string {
  if (!text || typeof text !== "string") return "";

  let cleaned = text;

  // 1. Indian Aadhaar Number: 12 digits, optional spaces/hyphens
  const aadhaarRegex = /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  cleaned = cleaned.replace(aadhaarRegex, "[REDACTED_AADHAAR]");

  // 2. Indian PAN Card Number: 5 letters, 4 digits, 1 letter
  const panRegex = /\b[A-Za-z]{5}\d{4}[A-Za-z]\b/g;
  cleaned = cleaned.replace(panRegex, "[REDACTED_PAN]");

  // 3. Indian Phone Numbers: 10 digits starting with 6,7,8,9
  const phoneRegex = /\b[6-9]\d{9}\b/g;
  cleaned = cleaned.replace(phoneRegex, "[REDACTED_CONTACT]");

  // 4. Email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  cleaned = cleaned.replace(emailRegex, "[REDACTED_EMAIL]");

  // 5. OTPs and sensitive tokens
  const otpRegex = /\b(otp|password|pin|secret)[\s:=]+([a-zA-Z0-9!@#$%^&*]{4,30})\b/gi;
  cleaned = cleaned.replace(otpRegex, "$1: [REDACTED]");

  return cleaned;
}
