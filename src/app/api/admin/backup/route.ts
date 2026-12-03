import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { DepartmentRepository } from "@/lib/repositories/departmentRepository";
import { DocumentRepository } from "@/lib/repositories/documentRepository";
import { KnowledgeRepository } from "@/lib/repositories/knowledgeRepository";
import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { SettingsRepository } from "@/lib/repositories/settingsRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";
import { apiError, apiServerError, apiSuccess } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const ALLOWED_RESTORE_COLLECTIONS = new Set([
  "services",
  "schemes",
  "categories",
  "departments",
  "documents",
  "knowledgeBase",
  "governmentSources",
  "systemSettings",
]);

function computeSnapshotChecksum(collections: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(collections))
    .digest("hex");
}

function sanitizeBackupRecord(raw: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    if (
      (k === "official_url" || k === "website_url" || k === "action_url" || k === "source_url") &&
      typeof v === "string" &&
      v.trim() !== ""
    ) {
      const safe = sanitizeUrl(v);
      if (!safe) {
        throw new Error(`Invalid URI scheme in field '${k}' during backup validation`);
      }
      clean[k] = safe;
    } else if (typeof v === "string") {
      clean[k] = sanitizeText(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

const backupRestoreSchema = z
  .object({
    dryRun: z.boolean().default(true),
    snapshot: z
      .object({
        version: z.literal(1),
        checksumSha256: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
        collections: z
          .object({
            services: z.array(z.record(z.string(), z.unknown())).max(5000).optional(),
            schemes: z.array(z.record(z.string(), z.unknown())).max(1000).optional(),
            categories: z.array(z.record(z.string(), z.unknown())).max(200).optional(),
            departments: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
            documents: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
            knowledgeBase: z.array(z.record(z.string(), z.unknown())).max(2000).optional(),
            governmentSources: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
            systemSettings: z.record(z.string(), z.unknown()).optional(),
          })
          .strict(),
      })
      .strict(),
  })
  .strict();

export async function GET() {
  const auth = await authorizeAdmin("SUPER_ADMIN");
  if (auth.error) return auth.error;

  try {
    const [servicesRes, schemes, categories, departments, documents, knowledgeBase, governmentSources, systemSettings] =
      await Promise.all([
        ServiceRepository.list({ pageSize: 5000, onlyPublished: false }),
        SchemeRepository.list(undefined, undefined, false),
        CategoryRepository.list(),
        DepartmentRepository.list(),
        DocumentRepository.list(),
        KnowledgeRepository.list(),
        SourceRepository.list(),
        SettingsRepository.get(),
      ]);

    const collections = {
      services: servicesRes.services,
      schemes,
      categories,
      departments,
      documents,
      knowledgeBase,
      governmentSources,
      systemSettings,
    };

    const snapshot = {
      version: 1 as const,
      exportedAt: new Date().toISOString(),
      source: adminDb ? "firestore" : "in-memory-fallback",
      checksumSha256: computeSnapshotChecksum(collections),
      counts: {
        services: servicesRes.services.length,
        schemes: schemes.length,
        categories: categories.length,
        departments: departments.length,
        documents: documents.length,
        knowledgeBase: knowledgeBase.length,
        governmentSources: governmentSources.length,
      },
      collections,
    };

    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "VERIFY",
      collectionName: "backup",
      documentId: "snapshot-export",
      details: `Exported catalog backup snapshot (${snapshot.counts.services} services, ${snapshot.counts.schemes} schemes)`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(snapshot, "System catalog backup snapshot generated");
  } catch (err: any) {
    return apiServerError("Failed to generate backup snapshot", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "SUPER_ADMIN", backupRestoreSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const cols = data.snapshot.collections;
    if (data.snapshot.checksumSha256) {
      const expected = computeSnapshotChecksum(cols);
      if (expected !== data.snapshot.checksumSha256.toLowerCase()) {
        return apiError(
          "Backup snapshot checksum verification failed (possible corruption or tampering).",
          "CHECKSUM_MISMATCH",
          422
        );
      }
    }

    const counts: Record<string, number> = {};
    const sanitizedCols: Record<string, Record<string, unknown>[]> = {};

    for (const [name, docs] of Object.entries(cols)) {
      if (!ALLOWED_RESTORE_COLLECTIONS.has(name)) continue;
      if (name === "systemSettings" && docs && !Array.isArray(docs) && typeof docs === "object") {
        sanitizedCols.systemSettings = [sanitizeBackupRecord({ ...(docs as Record<string, unknown>), id: "general" })];
        counts.systemSettings = 1;
        continue;
      }
      if (Array.isArray(docs)) {
        const cleanList: Record<string, unknown>[] = [];
        for (const doc of docs) {
          if (typeof doc.id !== "string" || !/^[a-zA-Z0-9_-]{2,120}$/.test(doc.id)) {
            return apiError(
              `Invalid document ID inside snapshot collection '${name}'`,
              "VALIDATION_ERROR",
              422
            );
          }
          cleanList.push(sanitizeBackupRecord(doc));
        }
        sanitizedCols[name] = cleanList;
        counts[name] = cleanList.length;
      }
    }

    if (data.dryRun) {
      return apiSuccess(
        {
          dryRun: true,
          checksumVerified: Boolean(data.snapshot.checksumSha256),
          validatedCollections: counts,
        },
        "Backup snapshot validated cleanly (dryRun=true, zero writes committed)"
      );
    }

    if (!adminDb) {
      return apiError(
        "Firestore Admin SDK is required to commit a full catalog restore.",
        "FIRESTORE_UNCONFIGURED",
        503
      );
    }

    let restoredDocs = 0;
    const metaUpdates: Record<string, boolean> = {};
    for (const [colName, docs] of Object.entries(sanitizedCols)) {
      if (!docs || docs.length === 0) continue;
      for (let i = 0; i < docs.length; i += 400) {
        const batch = adminDb.batch();
        const chunk = docs.slice(i, i + 400);
        for (const item of chunk) {
          const ref = adminDb.collection(colName).doc(String(item.id));
          batch.set(ref, item, { merge: true });
          restoredDocs += 1;
        }
        await batch.commit();
      }
      if (colName !== "systemSettings") {
        metaUpdates[colName] = true;
      }
    }

    if (Object.keys(metaUpdates).length > 0) {
      await adminDb
        .collection("_systemMeta")
        .doc("collections")
        .set({ ...metaUpdates, updatedAt: new Date().toISOString() }, { merge: true });
    }

    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "UPDATE",
      collectionName: "backup",
      documentId: "snapshot-restore",
      details: `Restored ${restoredDocs} catalog records from verified snapshot`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(
      { dryRun: false, restoredDocs, collections: counts },
      `Successfully restored ${restoredDocs} records from backup snapshot`
    );
  } catch (err: any) {
    if (err instanceof Error && err.message.includes("Invalid URI scheme")) {
      return apiError(err.message, "VALIDATION_ERROR", 422);
    }
    return apiServerError("Failed to restore backup snapshot", err?.message);
  }
}
