import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { DailyUpdateCategory, DailyUpdateRecord } from "@/types/daily-update";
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

const DATA_DIR = path.join(process.cwd(), ".makkal-data");
const UPDATES_FILE = path.join(DATA_DIR, "daily-updates.json");

const globalForDaily = globalThis as unknown as {
  __makkalDailyUpdatesCache?: DailyUpdateRecord[];
  __makkalDailyUpdatesDbCache?: { docs: DailyUpdateRecord[]; expiresAt: number };
};

function readDiskUpdates(): DailyUpdateRecord[] {
  if (globalForDaily.__makkalDailyUpdatesCache) {
    return globalForDaily.__makkalDailyUpdatesCache.filter((u) => !u.id?.startsWith("upd-seed-"));
  }
  try {
    if (fs.existsSync(UPDATES_FILE)) {
      const raw = fs.readFileSync(UPDATES_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const clean = (parsed as DailyUpdateRecord[]).filter((u) => !u.id?.startsWith("upd-seed-"));
        globalForDaily.__makkalDailyUpdatesCache = clean;
        return clean;
      }
    }
  } catch {
    // Start clean with zero pre-seeded updates
  }

  return [];
}

function writeDiskUpdates(records: DailyUpdateRecord[]): void {
  globalForDaily.__makkalDailyUpdatesCache = records;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${UPDATES_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), "utf8");
    fs.renameSync(tmpFile, UPDATES_FILE);
  } catch {
    // On read-only serverless filesystems without Firestore, memory cache remains active
  }
}

function invalidatePages(): void {
  globalForDaily.__makkalDailyUpdatesDbCache = undefined;
  invalidateHomePayloadCache();
  try {
    revalidatePath("/");
    revalidatePath("/daily-updates");
  } catch {
    // Outside Next.js request context
  }
}

export class DailyUpdateRepository {
  private static async loadAllFromDb(): Promise<DailyUpdateRecord[] | null> {
    const db = getActiveAdminDb();
    if (!db) return null;
    const cached = globalForDaily.__makkalDailyUpdatesDbCache;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.docs;
    }
    try {
      const snap = await withDevFirestoreTimeout(
        db.collection("dailyUpdates").get(),
        "DailyUpdateRepository.loadAllFromDb"
      );
      if (!snap.empty) {
        const docs = snap.docs
          .map((d) => d.data() as DailyUpdateRecord)
          .filter((item) => !item.id?.startsWith("upd-seed-"));
        globalForDaily.__makkalDailyUpdatesDbCache = { docs, expiresAt: Date.now() + 15_000 };
        return docs;
      }
      const initialized = await isCollectionInitialized("dailyUpdates");
      if (!initialized) {
        await markCollectionInitialized("dailyUpdates");
      }
      globalForDaily.__makkalDailyUpdatesDbCache = { docs: [], expiresAt: Date.now() + 15_000 };
      return [];
    } catch (err) {
      handleFirestoreError("DailyUpdateRepository.loadAllFromDb", err);
      return null;
    }
  }

  static async list(options?: {
    onlyPublished?: boolean;
    category?: DailyUpdateCategory | "all";
    district?: string;
  }): Promise<DailyUpdateRecord[]> {
    let items = await this.loadAllFromDb();
    if (items === null) {
      assertFirestoreForProduction("DailyUpdateRepository.list");
      items = readDiskUpdates();
    }

    const filtered = items.filter((item) => {
      if (item.id?.startsWith("upd-seed-")) return false;
      if (options?.onlyPublished && !item.isPublished) return false;
      if (options?.category && options.category !== "all" && item.category !== options.category) {
        return false;
      }
      if (
        options?.district &&
        options.district !== "all" &&
        options.district !== "All Tamil Nadu"
      ) {
        const dLower = options.district.toLowerCase();
        const itemDist = item.district.toLowerCase();
        if (itemDist !== "all tamil nadu" && !itemDist.includes(dLower)) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }

  static async create(
    input: Omit<DailyUpdateRecord, "id" | "createdAt" | "updatedAt" | "createdBy">,
    adminEmail = "system",
    adminId = "system"
  ): Promise<DailyUpdateRecord> {
    const now = new Date().toISOString();
    const id = `upd-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
    const record: DailyUpdateRecord = stripUndefined({
      ...input,
      id,
      createdBy: adminEmail === "system" ? "MAKKAL AI Admin" : "Verified Admin",
      createdAt: now,
      updatedAt: now,
    });

    let wroteDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("dailyUpdates").doc(id).set(record),
          "DailyUpdateRepository.create"
        );
        await markCollectionInitialized("dailyUpdates");
        wroteDb = true;
      } catch (err) {
        handleFirestoreError("DailyUpdateRepository.create", err);
      }
    }
    if (!wroteDb) {
      assertFirestoreForProduction("DailyUpdateRepository.create");
      const current = readDiskUpdates();
      writeDiskUpdates([record, ...current]);
    }

    invalidatePages();
    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "CREATE",
      collectionName: "dailyUpdates",
      documentId: id,
      details: `Published daily update [${record.category}]: ${record.title_en}`,
      actionResult: "SUCCESS",
    });

    return record;
  }

  static async update(
    id: string,
    patch: Partial<Omit<DailyUpdateRecord, "id" | "createdAt" | "createdBy">>,
    adminEmail = "system",
    adminId = "system"
  ): Promise<DailyUpdateRecord | null> {
    const all = await this.list({ onlyPublished: false });
    const existing = all.find((x) => x.id === id);
    if (!existing) return null;

    const updated: DailyUpdateRecord = stripUndefined({
      ...existing,
      ...patch,
      id,
      updatedAt: new Date().toISOString(),
    });

    let wroteDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("dailyUpdates").doc(id).set(updated, { merge: true }),
          "DailyUpdateRepository.update"
        );
        wroteDb = true;
      } catch (err) {
        handleFirestoreError("DailyUpdateRepository.update", err);
      }
    }
    if (!wroteDb) {
      assertFirestoreForProduction("DailyUpdateRepository.update");
      const current = readDiskUpdates();
      writeDiskUpdates(current.map((item) => (item.id === id ? updated : item)));
    }

    invalidatePages();
    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "UPDATE",
      collectionName: "dailyUpdates",
      documentId: id,
      details: `Updated daily update [${updated.category}]: ${updated.title_en}`,
      actionResult: "SUCCESS",
    });

    return updated;
  }

  static async delete(
    id: string,
    adminEmail = "system",
    adminId = "system"
  ): Promise<boolean> {
    const all = await this.list({ onlyPublished: false });
    const existing = all.find((x) => x.id === id);
    if (!existing) return false;

    let deletedDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("dailyUpdates").doc(id).delete(),
          "DailyUpdateRepository.delete"
        );
        deletedDb = true;
      } catch (err) {
        handleFirestoreError("DailyUpdateRepository.delete", err);
      }
    }
    if (!deletedDb) {
      assertFirestoreForProduction("DailyUpdateRepository.delete");
      const current = readDiskUpdates();
      writeDiskUpdates(current.filter((item) => item.id !== id));
    }

    invalidatePages();
    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "DELETE",
      collectionName: "dailyUpdates",
      documentId: id,
      details: `Deleted daily update: ${existing.title_en}`,
      actionResult: "SUCCESS",
    });

    return true;
  }
}
