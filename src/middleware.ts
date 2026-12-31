import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "makkal_ai_session";
const CSC_SESSION_COOKIE_NAME = "makkal_ai_csc_session";
const VALID_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "EDITOR"]);

function base64UrlToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlUtf8(b64url: string): string {
  const bytes = base64UrlToBytes(b64url);
  return new TextDecoder().decode(bytes);
}

async function verifySessionTokenEdge(token: string): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return false;

  const secret = process.env.SESSION_SECRET?.trim().replace(/^["']|["']$/g, "");
  if (!secret || secret.length < 16) {
    // Fail closed if SESSION_SECRET is unconfigured
    return false;
  }

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const sigBytes = base64UrlToBytes(signature);
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength
    ) as ArrayBuffer;
    const dataBytes = enc.encode(encodedPayload);
    const isValid = await crypto.subtle.verify("HMAC", key, sigBuffer, dataBytes);
    if (!isValid) return false;

    const payload = JSON.parse(decodeBase64UrlUtf8(encodedPayload));
    if (
      !payload ||
      typeof payload.uid !== "string" ||
      typeof payload.email !== "string" ||
      !VALID_ROLES.has(payload.role)
    ) {
      return false;
    }

    if (
      typeof payload.expiresAt !== "number" ||
      !Number.isFinite(payload.expiresAt) ||
      payload.expiresAt <= Date.now()
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

async function verifyCscSessionTokenEdge(token: string): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return false;

  const secret = process.env.SESSION_SECRET?.trim().replace(/^["']|["']$/g, "");
  try {
    if (secret && secret.length >= 16) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        "raw",
        enc.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"]
      );
      const sigBytes = base64UrlToBytes(signature);
      const sigBuffer = sigBytes.buffer.slice(
        sigBytes.byteOffset,
        sigBytes.byteOffset + sigBytes.byteLength
      ) as ArrayBuffer;
      const isValid = await crypto.subtle.verify("HMAC", key, sigBuffer, enc.encode(encodedPayload));
      if (!isValid) return false;
    } else if (process.env.NODE_ENV === "production") {
      return false;
    }

    const payload = JSON.parse(decodeBase64UrlUtf8(encodedPayload));
    if (
      !payload ||
      payload.role !== "CSC_PARTNER" ||
      typeof payload.centerId !== "string" ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Date.now()
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authenticated = sessionCookie
      ? await verifySessionTokenEdge(sessionCookie)
      : false;
    if (authenticated) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authenticated = sessionCookie
      ? await verifySessionTokenEdge(sessionCookie)
      : false;

    if (!authenticated) {
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname === "/csc/dashboard" || pathname.startsWith("/csc/dashboard/")) {
    const cscCookie = request.cookies.get(CSC_SESSION_COOKIE_NAME)?.value;
    const authenticated = cscCookie
      ? await verifyCscSessionTokenEdge(cscCookie)
      : false;

    if (!authenticated) {
      return NextResponse.redirect(new URL("/csc/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/csc/dashboard", "/csc/dashboard/:path*"],
};
