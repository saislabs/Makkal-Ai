import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { GovernmentService, ServiceStatus } from "@/types/service";
import { SERVICES_DATA } from "@/data/mock";
import { AuditRepository } from "./auditRepository";
import { invalidateHomePayloadCache } from "@/lib/services/home-payload";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

let inMemoryServices: GovernmentService[] = [...SERVICES_DATA];

const CATALOG_CACHE_TTL_MS = 15_000;
let firestoreServicesCache: { docs: GovernmentService[]; expiresAt: number } | null = null;
let firestoreServicesInflight: Promise<GovernmentService[] | null> | null = null;

export interface ImportBatchRecord {
  batchId: string;
  fileName: string;
  importedCount: number;
  initialStatus: "draft" | "pending_verification";
  importedBy: string;
  status: "completed" | "partial_failure" | "failed";
  createdAt: string;
  errorMessage?: string;
}

let inMemoryImportBatches: ImportBatchRecord[] = [];

export interface ServiceFilterOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  department?: string;
  fee?: "all" | "free" | "paid";
  status?: string;
  onlyPublished?: boolean;
}

export class ServiceRepository {
  static invalidateCache(): void {
    firestoreServicesCache = null;
    firestoreServicesInflight = null;
    invalidateHomePayloadCache();
    try {
      revalidatePath("/");
      revalidatePath("/services");
      revalidatePath("/services/[slug]", "page");
      revalidatePath("/sitemap.xml");
    } catch {
      // Outside Next.js request context (e.g. CLI test suites)
    }
  }

  private static async loadAllFirestoreServices(): Promise<GovernmentService[] | null> {
    const db = getActiveAdminDb();
    if (!db) return null;
    const now = Date.now();
    if (firestoreServicesCache && firestoreServicesCache.expiresAt > now) {
      return firestoreServicesCache.docs;
    }
    if (firestoreServicesInflight) {
      return firestoreServicesInflight;
    }

    firestoreServicesInflight = (async () => {
      try {
        const snapshot = await withDevFirestoreTimeout(
          db.collection("services").get(),
          "ServiceRepository.loadAllFirestoreServices"
        );
        if (!snapshot.empty) {
          const docs = snapshot.docs.map((doc) => doc.data() as GovernmentService);
          firestoreServicesCache = { docs, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS };
          return docs;
        }
        const initialized = await isCollectionInitialized("services");
        if (initialized) {
          firestoreServicesCache = { docs: [], expiresAt: Date.now() + CATALOG_CACHE_TTL_MS };
          return [];
        }
        return null;
      } catch (err) {
        handleFirestoreError("ServiceRepository.loadAllFirestoreServices", err);
        return null;
      } finally {
        firestoreServicesInflight = null;
      }
    })();

    return firestoreServicesInflight;
  }

  static async list(options: ServiceFilterOptions = {}): Promise<{
    services: GovernmentService[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const page = Math.max(1, options.page || 1);
    const pageSize = Math.min(1000, Math.max(1, options.pageSize || 10));
    let all: GovernmentService[] = [];

    assertFirestoreForProduction("ServiceRepository.list");

    const cachedFirestore = await this.loadAllFirestoreServices();
    all = cachedFirestore !== null ? [...cachedFirestore] : [...inMemoryServices];

    const filtered = all.filter((s) => {
      if (options.onlyPublished && s.status !== "published") return false;
      if (options.status && options.status !== "all" && s.status !== options.status) return false;

      if (options.category && options.category !== "all" && s.category_id !== options.category) {
        return false;
      }

      if (options.department && options.department !== "all") {
        if (!s.department_en.toLowerCase().includes(options.department.toLowerCase())) {
          return false;
        }
      }

      if (options.fee && options.fee !== "all") {
        if (options.fee === "free" && s.fee_amount > 0) return false;
        if (options.fee === "paid" && s.fee_amount === 0) return false;
      }

      if (options.search && options.search.trim()) {
        const q = options.search.trim().toLowerCase();
        const matches =
          s.title_en.toLowerCase().includes(q) ||
          s.title_ta.toLowerCase().includes(q) ||
          s.department_en.toLowerCase().includes(q) ||
          s.department_ta.toLowerCase().includes(q) ||
          s.short_desc_en.toLowerCase().includes(q) ||
          s.short_desc_ta.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const start = (page - 1) * pageSize;
    const paginated = filtered.slice(start, start + pageSize);

    return {
      services: paginated,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  static async getById(id: string): Promise<GovernmentService | null> {
    assertFirestoreForProduction("ServiceRepository.getById");
    const cachedFirestore = await this.loadAllFirestoreServices();
    if (cachedFirestore !== null) {
      return cachedFirestore.find((s) => s.id === id) || null;
    }
    return inMemoryServices.find((s) => s.id === id) || null;
  }

  static async getBySlug(slug: string): Promise<GovernmentService | null> {
    assertFirestoreForProduction("ServiceRepository.getBySlug");
    const cachedFirestore = await this.loadAllFirestoreServices();
    if (cachedFirestore !== null) {
      return cachedFirestore.find((s) => s.slug === slug) || null;
    }
    return inMemoryServices.find((s) => s.slug === slug) || null;
  }

  static async create(
    data: Omit<GovernmentService, "id">,
    adminEmail = "system",
    adminId = "system"
  ): Promise<GovernmentService> {
    assertFirestoreForProduction("ServiceRepository.create");
    const id = "srv-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newService: GovernmentService = stripUndefined({
      ...data,
      id,
    });

    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("services").doc(id).set(newService),
          "ServiceRepository.create"
        );
        await markCollectionInitialized("services");
      } catch (err) {
        handleFirestoreError("ServiceRepository.create", err);
      }
    }

    this.invalidateCache();
    inMemoryServices.unshift(newService);

    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "CREATE",
      collectionName: "services",
      documentId: id,
      newVersion: newService,
      details: `Created service: ${newService.title_en}`,
      actionResult: "SUCCESS",
    });

    return newService;
  }

  static async update(
    id: string,
    data: Partial<GovernmentService>,
    adminEmail = "system",
    adminId = "system",
    skipAudit = false
  ): Promise<GovernmentService | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updated: GovernmentService = stripUndefined({
      ...existing,
      ...data,
      id,
    });

    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("services").doc(id).set(updated, { merge: true }),
          "ServiceRepository.update"
        );
        await markCollectionInitialized("services");
      } catch (err) {
        handleFirestoreError("ServiceRepository.update", err);
      }
    }

    this.invalidateCache();
    inMemoryServices = inMemoryServices.map((s) => (s.id === id ? updated : s));

    if (!skipAudit) {
      await AuditRepository.log({
        adminId,
        adminEmail,
        actionType: "UPDATE",
        collectionName: "services",
        documentId: id,
        previousVersion: existing,
        newVersion: updated,
        details: `Updated service: ${updated.title_en}`,
        actionResult: "SUCCESS",
      });
    }

    return updated;
  }

  static async setPublishStatus(
    id: string,
    status: ServiceStatus,
    adminEmail = "system",
    adminId = "system"
  ): Promise<GovernmentService | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updated = await this.update(id, { status }, adminEmail, adminId, true);
    if (updated) {
      const actionType =
        status === "published"
          ? "PUBLISH"
          : status === "archived"
          ? "ARCHIVE"
          : status === "verified"
          ? "VERIFY"
          : "UNPUBLISH";
      await AuditRepository.log({
        adminId,
        adminEmail,
        actionType,
        collectionName: "services",
        documentId: id,
        previousVersion: existing,
        newVersion: updated,
        details: `Changed service status (${existing.status} -> ${status}): ${updated.title_en}`,
        actionResult: "SUCCESS",
      });
    }
    return updated;
  }

  static async verifyRecord(
    id: string,
    adminEmail: string,
    notes?: string,
    adminId = "system"
  ): Promise<GovernmentService | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const today = new Date().toISOString().split("T")[0];
    const updated = await this.update(
      id,
      {
        status: "verified",
        verified_by: adminEmail,
        verification_date: today,
        last_verified_date: today,
        verified_at: new Date().toISOString(),
        verification_notes:
          notes || "Verified against official government source order; awaiting publication approval.",
      },
      adminEmail,
      adminId,
      true
    );

    if (updated) {
      await AuditRepository.log({
        adminId,
        adminEmail,
        actionType: "VERIFY",
        collectionName: "services",
        documentId: id,
        previousVersion: existing,
        newVersion: updated,
        details: `Verified service (awaiting publication): ${updated.title_en}`,
        actionResult: "SUCCESS",
      });
    }

    return updated;
  }

  static async verifyAndPublish(
    id: string,
    adminEmail: string,
    notes?: string,
    adminId = "system"
  ): Promise<GovernmentService | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const today = new Date().toISOString().split("T")[0];
    const updated = await this.update(
      id,
      {
        status: "published",
        verified_by: adminEmail,
        verification_date: today,
        last_verified_date: today,
        verified_at: new Date().toISOString(),
        verification_notes:
          notes || "Verified and confirmed against official government source order.",
      },
      adminEmail,
      adminId,
      true
    );

    if (updated) {
      await AuditRepository.log({
        adminId,
        adminEmail,
        actionType: "VERIFY",
        collectionName: "services",
        documentId: id,
        previousVersion: existing,
        newVersion: updated,
        details: `Verified & Published service: ${updated.title_en} (${updated.official_url})`,
        actionResult: "SUCCESS",
      });
    }

    return updated;
  }

  static async rejectService(
    id: string,
    adminEmail: string,
    reason?: string,
    adminId = "system"
  ): Promise<GovernmentService | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updated = await this.update(
      id,
      {
        status: "rejected",
        verification_notes: reason || "Rejected by administrator during verification.",
      },
      adminEmail,
      adminId,
      true
    );

    if (updated) {
      await AuditRepository.log({
        adminId,
        adminEmail,
        actionType: "UNPUBLISH",
        collectionName: "services",
        documentId: id,
        previousVersion: existing,
        newVersion: updated,
        details: `Rejected service: ${updated.title_en}. Reason: ${reason || "N/A"}`,
        actionResult: "SUCCESS",
      });
    }

    return updated;
  }

  static async importBatch(
    servicesToImport: Omit<GovernmentService, "id">[],
    adminEmail = "system",
    batchId = "batch-" + Date.now(),
    adminId = "system",
    options: {
      fileName?: string;
      initialStatus?: "draft" | "pending_verification";
    } = {}
  ): Promise<{ importedCount: number; services: GovernmentService[] }> {
    assertFirestoreForProduction("ServiceRepository.importBatch");
    const createdList: GovernmentService[] = [];
    const timestamp = new Date().toISOString();
    const safeInitialStatus =
      options.initialStatus === "draft" ? "draft" : "pending_verification";

    for (let i = 0; i < servicesToImport.length; i++) {
      const item = servicesToImport[i];
      const id =
        "srv-bulk-" +
        Date.now() +
        "-" +
        (i + 1) +
        "-" +
        Math.random().toString(36).substring(2, 6);
      const itemStatus =
        item.status === "draft" ? "draft" : safeInitialStatus;
      const fullService: GovernmentService = {
        ...item,
        id,
        status: itemStatus,
        imported_at: timestamp,
        batch_id: batchId,
      };
      createdList.push(fullService);
    }

    const batchMeta: ImportBatchRecord = {
      batchId,
      fileName: options.fileName || "bulk_import.xlsx",
      importedCount: createdList.length,
      initialStatus: safeInitialStatus,
      importedBy: adminId,
      status: "completed",
      createdAt: timestamp,
    };

    const dbImport = getActiveAdminDb();
    if (dbImport) {
      let committed = 0;
      try {
        const chunkSize = 400;
        for (let i = 0; i < createdList.length; i += chunkSize) {
          const chunk = createdList.slice(i, i + chunkSize);
          const batch = dbImport.batch();
          for (const s of chunk) {
            const ref = dbImport.collection("services").doc(s.id);
            batch.set(ref, stripUndefined(s));
          }
          await withDevFirestoreTimeout(batch.commit(), "ServiceRepository.bulkCreate", 5000);
          committed += chunk.length;
        }
        await markCollectionInitialized("services");
        await withDevFirestoreTimeout(
          dbImport.collection("importBatches").doc(batchId).set(stripUndefined(batchMeta)),
          "ServiceRepository.bulkCreate.meta"
        );
      } catch (err: any) {
        const errMsg = err?.message || String(err);
        await dbImport
          .collection("importBatches")
          .doc(batchId)
          .set(
            stripUndefined({
              ...batchMeta,
              importedCount: committed,
              status: committed > 0 ? "partial_failure" : "failed",
              errorMessage: errMsg.slice(0, 300),
            })
          )
          .catch(() => {});
        await AuditRepository.log({
          adminId,
          adminEmail,
          actionType: "CREATE",
          collectionName: "services",
          documentId: batchId,
          details: `Bulk import batch ${batchId} failed after ${committed}/${createdList.length} records`,
          actionResult: "FAILURE",
        }).catch(() => {});
        handleFirestoreError("ServiceRepository.bulkCreate", err);
      }
    }

    this.invalidateCache();
    inMemoryServices = [...createdList, ...inMemoryServices];
    inMemoryImportBatches.unshift(batchMeta);

    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "CREATE",
      collectionName: "services",
      documentId: batchId,
      details: `Bulk imported ${createdList.length} services (Batch ID: ${batchId}) with ${safeInitialStatus.toUpperCase()} status`,
      actionResult: "SUCCESS",
    });

    return {
      importedCount: createdList.length,
      services: createdList,
    };
  }

  static async listImportBatches(limit = 25): Promise<ImportBatchRecord[]> {
    assertFirestoreForProduction("ServiceRepository.listImportBatches");
    const db = getActiveAdminDb();
    if (db) {
      try {
        const snap = await withDevFirestoreTimeout(
          db
            .collection("importBatches")
            .orderBy("createdAt", "desc")
            .limit(limit)
            .get(),
          "ServiceRepository.listImportBatches"
        );
        return snap.docs.map((d) => d.data() as ImportBatchRecord);
      } catch (err) {
        handleFirestoreError("ServiceRepository.listImportBatches", err);
      }
    }
    return inMemoryImportBatches.slice(0, limit);
  }

  static async findExistingDuplicates(
    titles: string[],
    serviceIds: string[] = []
  ): Promise<{ duplicateTitles: string[]; duplicateServiceIds: string[] }> {
    assertFirestoreForProduction("ServiceRepository.findExistingDuplicates");
    let docsForCheck: Array<{ title_en: string; title_ta: string; service_id: string }> = [];
    let readFromFirestore = false;

    const dbDup = getActiveAdminDb();
    if (dbDup) {
      try {
        const snap = await withDevFirestoreTimeout(
          dbDup
            .collection("services")
            .select("title_en", "title_ta", "service_id", "id")
            .get(),
          "ServiceRepository.findExistingDuplicates"
        );
        if (!snap.empty || (await isCollectionInitialized("services"))) {
          docsForCheck = snap.docs.map((d) => ({
            title_en: String(d.data()?.title_en || ""),
            title_ta: String(d.data()?.title_ta || ""),
            service_id: String(d.data()?.service_id || d.data()?.id || ""),
          }));
          readFromFirestore = true;
        }
      } catch (err) {
        handleFirestoreError("ServiceRepository.findExistingDuplicates", err);
      }
    }

    if (!readFromFirestore) {
      docsForCheck = inMemoryServices.map((s) => ({
        title_en: s.title_en,
        title_ta: s.title_ta,
        service_id: s.service_id || s.id,
      }));
    }

    const existingEn = new Set(docsForCheck.map((s) => s.title_en.trim().toLowerCase()).filter(Boolean));
    const existingTa = new Set(docsForCheck.map((s) => s.title_ta.trim().toLowerCase()).filter(Boolean));
    const existingIds = new Set(docsForCheck.map((s) => s.service_id.trim().toLowerCase()).filter(Boolean));

    const duplicateTitles = titles.filter((t) => {
      const lower = t.trim().toLowerCase();
      return lower && (existingEn.has(lower) || existingTa.has(lower));
    });

    const duplicateServiceIds = serviceIds.filter((sid) => {
      const lower = sid.trim().toLowerCase();
      return lower && existingIds.has(lower);
    });

    return { duplicateTitles, duplicateServiceIds };
  }

  static async delete(
    id: string,
    adminEmail = "system",
    adminId = "system"
  ): Promise<boolean> {
    const existing = await this.getById(id);
    if (!existing) return false;

    const dbDelete = getActiveAdminDb();
    if (dbDelete) {
      try {
        await withDevFirestoreTimeout(
          dbDelete.collection("services").doc(id).delete(),
          "ServiceRepository.delete"
        );
        await markCollectionInitialized("services");
      } catch (err) {
        handleFirestoreError("ServiceRepository.delete", err);
      }
    }

    this.invalidateCache();
    inMemoryServices = inMemoryServices.filter((s) => s.id !== id);

    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "DELETE",
      collectionName: "services",
      documentId: id,
      previousVersion: existing,
      details: `Deleted service: ${existing.title_en}`,
      actionResult: "SUCCESS",
    });

    return true;
  }
}
