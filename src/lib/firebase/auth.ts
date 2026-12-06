/**
 * MAKKAL AI - Server-Side Authentication & Role-Based Authorization
 */

import { cookies } from "next/headers";
import { adminAuth, adminDb, isStrictProductionRuntime } from "./admin";
import { verifySessionTokenDistributed } from "@/lib/security/token";

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: AdminRole;
  department?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export const SESSION_COOKIE_NAME = "makkal_ai_session";

/**
 * Verifies the incoming session cookie from request headers.
 * Supports both Firebase Admin verified session cookies and cryptographically signed HMAC tokens.
 * Enforces signature validation, expiration checking, and role resolution.
 */
export async function getAuthenticatedAdmin(): Promise<AdminUserRecord | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    return null;
  }

  // 1. Try Firebase Admin session cookie verification if available
  if (adminAuth) {
    try {
      const decodedClaims = await adminAuth.verifySessionCookie(
        sessionCookie,
        true
      );
      const uid = decodedClaims.uid;

      // Require explicit active record in adminUsers when Firestore Admin SDK is available
      if (adminDb) {
        const userDoc = await adminDb.collection("adminUsers").doc(uid).get();
        if (!userDoc.exists) {
          return null;
        }
        const data = userDoc.data() as AdminUserRecord;
        if (data.isActive === false) {
          return null;
        }
        const role = data.role as AdminRole;
        if (role !== "SUPER_ADMIN" && role !== "ADMIN" && role !== "EDITOR") {
          return null;
        }
        return {
          uid,
          email: decodedClaims.email || data.email,
          displayName: data.displayName || "Admin User",
          role,
          department: data.department,
          isActive: true,
          createdAt: data.createdAt || new Date().toISOString(),
        };
      }

      // Without Firestore directory, require explicit signed custom role claim (never infer from email)
      const claimRole = decodedClaims.role as AdminRole | undefined;
      if (claimRole === "SUPER_ADMIN" || claimRole === "ADMIN" || claimRole === "EDITOR") {
        return {
          uid,
          email: decodedClaims.email || "",
          displayName: "Verified Administrator",
          role: claimRole,
          isActive: true,
          createdAt: new Date().toISOString(),
        };
      }
      return null;
    } catch {
      // Fall through to cryptographic HMAC verification
    }
  }

  // 2. Cryptographic session token verification (HMAC-SHA256 + revocation + expiration)
  const verified = await verifySessionTokenDistributed(sessionCookie);
  if (verified && verified.email && verified.role) {
    // Enforce live adminUsers status/role for non-bootstrap accounts (or when directory entry exists)
    let liveRole = verified.role as AdminRole;
    let liveDisplayName = verified.displayName || "Admin Officer";
    let liveDepartment = verified.department;

    if (adminDb && verified.uid) {
      try {
        const userDoc = await adminDb.collection("adminUsers").doc(verified.uid).get();
        if (userDoc.exists) {
          const data = userDoc.data() as AdminUserRecord;
          if (data.isActive === false) {
            return null;
          }
          if (data.role === "SUPER_ADMIN" || data.role === "ADMIN" || data.role === "EDITOR") {
            liveRole = data.role;
          } else {
            return null;
          }
          if (data.displayName) liveDisplayName = data.displayName;
          if (data.department) liveDepartment = data.department;
        } else if (verified.uid !== "super-admin-01") {
          // Non-bootstrap accounts must remain registered in adminUsers
          return null;
        }
      } catch {
        if (isStrictProductionRuntime()) {
          return null;
        }
      }
    }

    return {
      uid: verified.uid || "admin-uid",
      email: verified.email,
      displayName: liveDisplayName,
      role: liveRole,
      department: liveDepartment,
      isActive: true,
      createdAt: new Date(verified.issuedAt || Date.now()).toISOString(),
    };
  }

  return null;
}

/**
 * Checks if the current request is from an administrator with the required minimum role.
 * Role Hierarchy: SUPER_ADMIN (3) > ADMIN (2) > EDITOR (1)
 */
export async function requireAdminRole(
  requiredRole: AdminRole = "EDITOR"
): Promise<AdminUserRecord> {
  const admin = await getAuthenticatedAdmin();

  if (!admin) {
    throw new Error("UNAUTHORIZED: Authentication required");
  }

  const roleHierarchy: Record<AdminRole, number> = {
    SUPER_ADMIN: 3,
    ADMIN: 2,
    EDITOR: 1,
  };

  const userLevel = roleHierarchy[admin.role] || 0;
  const requiredLevel = roleHierarchy[requiredRole] || 1;

  if (userLevel < requiredLevel) {
    throw new Error(
      `FORBIDDEN: Insufficient permissions. Required: ${requiredRole}`
    );
  }

  return admin;
}
