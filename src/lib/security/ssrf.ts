/**
 * Server-side SSRF Defense for Outbound Admin Audits
 * Resolves DNS A/AAAA records, blocks all private/reserved IPv4 & IPv6 ranges,
 * pins the verified IP directly on socket connection (preventing DNS rebinding TOCTOU),
 * validates every redirect hop safely, and enforces timeouts + response size limits.
 */

import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { isPrivateOrReservedHostname, sanitizeUrl } from "./sanitize";

function decodeMappedIpv6ToIpv4(normalizedIpv6: string): string | null {
  const after = normalizedIpv6.slice("::ffff:".length);
  if (net.isIP(after) === 4) return after;
  const hexPair = after.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexPair) {
    const hi = Number.parseInt(hexPair[1], 16);
    const lo = Number.parseInt(hexPair[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  return null;
}

export function isPrivateIpAddress(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const family = net.isIP(ip);
  if (family === 0) return true;

  if (family === 4) {
    const parts = ip.split(".").map(Number);
    const [a, b, c] = parts;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 169 && b === 254) return true; // Link-local & Cloud Metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
    if (a === 192 && b === 88 && c === 99) return true; // 6to4 relay
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return true; // Benchmark / TEST-NET-2
    if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
    return false;
  }

  if (
    ip === "::" ||
    ip === "::1" ||
    ip === "0:0:0:0:0:0:0:0" ||
    ip === "0:0:0:0:0:0:0:1" ||
    ip.startsWith("fe80:") ||
    ip.startsWith("fec0:") ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("ff") ||
    ip.startsWith("64:ff9b:") ||
    ip.startsWith("100:") ||
    ip.startsWith("2001:") ||
    ip.startsWith("2002:")
  ) {
    return true;
  }

  if (ip.startsWith("::ffff:")) {
    const mapped = decodeMappedIpv6ToIpv4(ip);
    if (!mapped) return true;
    return isPrivateIpAddress(mapped);
  }

  return false;
}

export async function resolveAndValidatePublicUrl(
  rawUrl: unknown
): Promise<
  | { ok: true; url: string; resolvedIp: string; family: 4 | 6 }
  | { ok: false; reason: string }
> {
  const safeUrl = sanitizeUrl(rawUrl);
  if (!safeUrl) {
    return { ok: false, reason: "Invalid or unsupported URL scheme (only http/https allowed)" };
  }

  let parsed: URL;
  try {
    parsed = new URL(safeUrl);
  } catch {
    return { ok: false, reason: "Malformed URL" };
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isPrivateOrReservedHostname(host)) {
    return { ok: false, reason: "Private, loopback, or internal hostnames are blocked (SSRF guard)" };
  }

  const ipFamily = net.isIP(host);
  if (ipFamily === 4 || ipFamily === 6) {
    if (isPrivateIpAddress(host)) {
      return { ok: false, reason: "Private or reserved IP targets are blocked (SSRF guard)" };
    }
    return { ok: true, url: safeUrl, resolvedIp: host, family: ipFamily };
  }

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: "DNS lookup returned no addresses" };
    }
    for (const rec of records) {
      if (isPrivateIpAddress(rec.address)) {
        return { ok: false, reason: "Target domain resolves to a private or reserved IP address" };
      }
    }
    const primary = records[0];
    return {
      ok: true,
      url: safeUrl,
      resolvedIp: primary.address,
      family: primary.family === 6 ? 6 : 4,
    };
  } catch {
    return { ok: false, reason: "Unable to resolve target hostname safely" };
  }
}

function sendPinnedHttpRequest(
  targetUrl: URL,
  resolvedIp: string,
  family: 4 | 6,
  method: "HEAD" | "GET",
  timeoutMs: number,
  maxBytes: number
): Promise<{ statusCode: number; location?: string }> {
  return new Promise((resolve, reject) => {
    const isHttps = targetUrl.protocol === "https:";
    const transport = isHttps ? https : http;
    const req = transport.request(
      {
        protocol: targetUrl.protocol,
        hostname: targetUrl.hostname,
        port: targetUrl.port || (isHttps ? 443 : 80),
        path: `${targetUrl.pathname}${targetUrl.search}`,
        method,
        timeout: timeoutMs,
        headers: {
          Host: targetUrl.host,
          "User-Agent": "MAKKAL-AI-SourceAudit/1.0",
        },
        ...(isHttps ? { servername: targetUrl.hostname } : {}),
        // Pin socket connection strictly to the already-validated IP (prevents DNS rebinding TOCTOU)
        lookup: (_hostname, options, cb: any) => {
          if (typeof options === "object" && options && "all" in options && options.all) {
            cb(null, [{ address: resolvedIp, family }]);
            return;
          }
          cb(null, resolvedIp, family);
        },
      },
      (res) => {
        let received = 0;
        res.on("data", (chunk: Buffer) => {
          received += chunk.byteLength;
          if (received > maxBytes) {
            req.destroy(new Error("Response size limit exceeded"));
          }
        });
        res.on("end", () => {
          const locHeader = res.headers.location;
          const location = Array.isArray(locHeader) ? locHeader[0] : locHeader;
          resolve({ statusCode: res.statusCode || 0, location });
        });
        res.on("error", reject);
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request timed out"));
    });
    req.on("error", reject);
    req.end();
  });
}

export interface OutboundProbeResult {
  ok: boolean;
  finalUrl?: string;
  statusCode?: number;
  blockedReason?: string;
  networkError?: string;
}

/**
 * Executes a DNS-pinned, redirect-validated, bounded outbound probe for Admin source auditing.
 */
export async function safeOutboundProbe(
  rawUrl: unknown,
  options: {
    method?: "HEAD" | "GET";
    maxRedirects?: number;
    timeoutMs?: number;
    maxBytes?: number;
  } = {}
): Promise<OutboundProbeResult> {
  const method = options.method || "HEAD";
  const maxRedirects = options.maxRedirects ?? 4;
  const timeoutMs = options.timeoutMs ?? 5000;
  const maxBytes = options.maxBytes ?? 64 * 1024;

  const visited = new Set<string>();
  let currentRaw: unknown = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = await resolveAndValidatePublicUrl(currentRaw);
    if (!check.ok) {
      return { ok: false, blockedReason: check.reason };
    }
    if (visited.has(check.url)) {
      return { ok: false, blockedReason: "Redirect loop detected" };
    }
    visited.add(check.url);

    let res: { statusCode: number; location?: string };
    try {
      res = await sendPinnedHttpRequest(
        new URL(check.url),
        check.resolvedIp,
        check.family,
        method,
        timeoutMs,
        maxBytes
      );
    } catch (err: any) {
      return {
        ok: false,
        finalUrl: check.url,
        networkError: err instanceof Error ? err.message : "Network error",
      };
    }

    const isRedirect =
      res.statusCode === 301 ||
      res.statusCode === 302 ||
      res.statusCode === 303 ||
      res.statusCode === 307 ||
      res.statusCode === 308;

    if (isRedirect && res.location) {
      if (hop >= maxRedirects) {
        return { ok: false, blockedReason: "Maximum redirect hop limit exceeded" };
      }
      try {
        currentRaw = new URL(res.location, check.url).toString();
      } catch {
        return { ok: false, blockedReason: "Malformed redirect Location header" };
      }
      continue;
    }

    return { ok: true, finalUrl: check.url, statusCode: res.statusCode };
  }

  return { ok: false, blockedReason: "Maximum redirect hop limit exceeded" };
}
