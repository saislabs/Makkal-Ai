import crypto from "node:crypto";
import { cookies } from "next/headers";

export const CSC_SESSION_COOKIE_NAME = "makkal_ai_csc_session";

const globalForCscAuth = globalThis as unknown as {
  __makkalCscDevSecret?: string;
};

function getCscSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim().replace(/^["']|["']$/g, "");
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SECURITY_CONFIGURATION_ERROR: SESSION_SECRET must be set (>= 16 chars) in production.");
  }
  if (!globalForCscAuth.__makkalCscDevSecret) {
    globalForCscAuth.__makkalCscDevSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForCscAuth.__makkalCscDevSecret;
}

export interface CscSessionPayload {
  centerId: string;
  cscCode: string;
  centerName: string;
  email: string;
  role: "CSC_PARTNER";
  issuedAt: number;
  expiresAt: number;
}

export function signCscSessionToken(payload: CscSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto.createHmac("sha256", getCscSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyCscSessionToken(token: string): CscSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expected = crypto.createHmac("sha256", getCscSecret()).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as CscSessionPayload;
    if (
      !parsed ||
      parsed.role !== "CSC_PARTNER" ||
      typeof parsed.centerId !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAuthenticatedCscSession(): Promise<CscSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CSC_SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyCscSessionToken(token);
}
