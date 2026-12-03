/**
 * MAKKAL AI - CSRF & Origin Verification
 * Verifies origin and referer headers on state-changing requests.
 */

import { NextRequest } from "next/server";

export function verifyCsrfOrigin(req: NextRequest | Request): boolean {
  const method = req.method.toUpperCase();

  // Safe read-only HTTP methods do not require CSRF checks
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");

  if (origin && host) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host.toLowerCase() === host.toLowerCase()) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  if (referer && host) {
    try {
      const refererUrl = new URL(referer);
      if (refererUrl.host.toLowerCase() === host.toLowerCase()) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // Strict same-origin check via Fetch Metadata (disallow sibling same-site subdomains)
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin") {
    return true;
  }

  // Allow empty Origin/Referer strictly in local non-production unit/integration tests
  if (!origin && !referer && process.env.NODE_ENV !== "production") {
    return true;
  }

  return false;
}
