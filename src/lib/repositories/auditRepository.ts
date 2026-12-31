import crypto from "node:crypto";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  stripUndefined,
  withDevFirestoreTimeout,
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

    const dbLog = getActiveAdminDb();
    if (dbLog) {
      try {
        await withDevFirestoreTimeout(
          dbLog.collection("auditLogs").doc(fullEntry.id).set(fullEntry),
          "AuditRepository.log"
        );
        return;
      } catch (err) {
        handleFirestoreError("AuditRepository.log", err);
      }
    }

    inMemoryAuditLogs.unshift(fullEntry);
  }

  static async list(limit = 50): Promise<AuditLogEntry[]> {
    assertFirestoreForProduction("AuditRepository.list");

    const dbList = getActiveAdminDb();
    if (dbList) {
      try {
        const snap = await withDevFirestoreTimeout(
          dbList.collection("auditLogs").orderBy("timestamp", "desc").limit(limit).get(),
          "AuditRepository.list"
        );
        return snap.docs.map((doc) => doc.data() as AuditLogEntry);
      } catch (err) {
        handleFirestoreError("AuditRepository.list", err);
      }
    }

    return inMemoryAuditLogs.slice(0, limit);
  }
}
