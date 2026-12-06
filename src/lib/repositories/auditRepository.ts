import crypto from "node:crypto";
import { adminDb } from "@/lib/firebase/admin";
import {
  assertFirestoreForProduction,
  handleFirestoreError,
  stripUndefined,
} from "./firestore-helpers";

export type AuditActionType =
  | "CREATE"
  | "UPDATE"
  | "VERIFY"
  | "PUBLISH"
  | "UNPUBLISH"
  | "ARCHIVE"
  | "DELETE"
  | "LOGIN"
  | "LOGOUT";

export interface AuditLogEntry {
  id: string;
  adminId: string;
  adminEmail: string;
  actionType: AuditActionType;
  collectionName: string;
  documentId: string;
  timestamp: string;
  previousVersion?: any;
  newVersion?: any;
  details?: string;
  actionResult: "SUCCESS" | "FAILED" | "FAILURE";
}

let inMemoryAuditLogs: AuditLogEntry[] = [];

export class AuditRepository {
  static async log(entry: Omit<AuditLogEntry, "id" | "timestamp">): Promise<void> {
    const safeEmail =
      !entry.adminEmail || entry.adminEmail === "system" || entry.adminEmail === "[REDACTED]"
        ? entry.adminEmail || "system"
        : "[REDACTED]";

    const fullEntry: AuditLogEntry = stripUndefined({
      ...entry,
      adminEmail: safeEmail,
      id: "audit-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6),
      timestamp: new Date().toISOString(),
    });

    assertFirestoreForProduction("AuditRepository.log");

    if (adminDb) {
      try {
        await adminDb.collection("auditLogs").doc(fullEntry.id).set(fullEntry);
        return;
      } catch (err) {
        handleFirestoreError("AuditRepository.log", err);
      }
    }

    inMemoryAuditLogs.unshift(fullEntry);
  }

  static async list(limit = 50): Promise<AuditLogEntry[]> {
    assertFirestoreForProduction("AuditRepository.list");

    if (adminDb) {
      try {
        const snap = await adminDb.collection("auditLogs").orderBy("timestamp", "desc").limit(limit).get();
        return snap.docs.map((doc) => doc.data() as AuditLogEntry);
      } catch (err) {
        handleFirestoreError("AuditRepository.list", err);
      }
    }

    return inMemoryAuditLogs.slice(0, limit);
  }
}
