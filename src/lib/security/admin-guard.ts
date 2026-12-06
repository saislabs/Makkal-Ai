import { NextRequest } from "next/server";
import { ZodSchema } from "zod";
import { AdminRole, AdminUserRecord, requireAdminRole } from "@/lib/firebase/auth";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  apiError,
  apiForbidden,
  apiServerError,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";

export function validateDocId(raw: string): string | null {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return /^[a-zA-Z0-9_-]{2,120}$/.test(trimmed) ? trimmed : null;
}

export function parsePositiveInt(
  raw: string | null,
  fallback: number,
  max: number
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export async function authorizeAdmin(
  requiredRole: AdminRole = "EDITOR"
): Promise<{ admin: AdminUserRecord; error?: never } | { admin?: never; error: Response }> {
  try {
    const admin = await requireAdminRole(requiredRole);
    return { admin };
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.includes("UNAUTHORIZED")) return { error: apiUnauthorized() };
    if (msg.includes("FORBIDDEN")) {
      return { error: apiForbidden("Insufficient permissions for this action") };
    }
    return { error: apiServerError("Authorization verification failed") };
  }
}

export async function guardAdminMutation<T = unknown>(
  req: NextRequest,
  requiredRole: AdminRole = "ADMIN",
  schema?: ZodSchema<T>
): Promise<
  | { admin: AdminUserRecord; data: T; error?: never }
  | { admin?: never; data?: never; error: Response }
> {
  if (!verifyCsrfOrigin(req)) {
    return { error: apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403) };
  }

  const auth = await authorizeAdmin(requiredRole);
  if (auth.error) return { error: auth.error };

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return { error: apiError("Invalid JSON request body", "INVALID_JSON", 400) };
  }

  if (schema) {
    const parsed = schema.safeParse(rawBody);
    if (!parsed.success) {
      return { error: apiValidationError(parsed.error.flatten()) };
    }
    return { admin: auth.admin, data: parsed.data };
  }

  return { admin: auth.admin, data: rawBody as T };
}
