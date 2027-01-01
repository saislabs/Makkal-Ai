import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { GovernmentScheme } from "@/types/service";
import { SCHEMES_DATA } from "@/data/mock";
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

let inMemorySchemes: GovernmentScheme[] = [...SCHEMES_DATA];

const SCHEME_CACHE_TTL_MS = 15_000;
let firestoreSchemesCache: { docs: GovernmentScheme[]; expiresAt: number } | null = null;
let firestoreSchemesInflight: Promise<GovernmentScheme[] | null> | null = null;

export class SchemeRepository {
  static invalidateCache(): void {
    firestoreSchemesCache = null;
    firestoreSchemesInflight = null;
    invalidateHomePayloadCache();
    try {
      revalidatePath("/");
      revalidatePath("/schemes");
      revalidatePath("/schemes/[slug]", "page");
      revalidatePath("/sitemap.xml");
    } catch {
      // Outside Next.js request context (e.g. CLI test suites)
    }
  }

  private static async loadAllFirestoreSchemes(): Promise<GovernmentScheme[] | null> {
    const db = getActiveAdminDb();
    if (!db) return null;
    const now = Date.now();
    if (firestoreSchemesCache && firestoreSchemesCache.expiresAt > now) {
      return firestoreSchemesCache.docs;
    }
    if (firestoreSchemesInflight) {
      return firestoreSchemesInflight;
    }

    firestoreSchemesInflight = (async () => {
      try {
        const snap = await withDevFirestoreTimeout(
          db.collection("schemes").get(),
          "SchemeRepository.loadAllFirestoreSchemes"
        );
        if (!snap.empty) {
          const docs = snap.docs.map((d) => d.data() as GovernmentScheme);
          firestoreSchemesCache = { docs, expiresAt: Date.now() + SCHEME_CACHE_TTL_MS };
          return docs;
        }
        const initialized = await isCollectionInitialized("schemes");
        if (initialized) {
          firestoreSchemesCache = { docs: [], expiresAt: Date.now() + SCHEME_CACHE_TTL_MS };
          return [];
        }
        return null;
      } catch (err) {
        handleFirestoreError("SchemeRepository.loadAllFirestoreSchemes", err);
        return null;
      } finally {
        firestoreSchemesInflight = null;
      }
    })();

    return firestoreSchemesInflight;
  }

  static async list(
    search?: string,
    department?: string,
    onlyPublished = false
  ): Promise<GovernmentScheme[]> {
    assertFirestoreForProduction("SchemeRepository.list");
    const cachedFirestore = await this.loadAllFirestoreSchemes();
    const all = cachedFirestore !== null ? [...cachedFirestore] : [...inMemorySchemes];

    return all.filter((s) => {
      if (onlyPublished && s.status !== "published") return false;
      if (department && department !== "all") {
        if (!s.department_en.toLowerCase().includes(department.toLowerCase())) return false;
      }
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        const stop = new Set(["the", "and", "for", "with", "how", "what", "who", "can", "get", "apply", "scheme", "thittam", "yaru", "epdi"]);
        const tokens = q.split(/[\s,?.!]+/).filter((t) => t.length >= 3 && !stop.has(t));
        const hay = `${s.title_en} ${s.title_ta} ${s.benefit_en} ${s.benefit_ta} ${s.short_desc_en} ${s.short_desc_ta} ${s.target_audience_en || ""}`.toLowerCase();
        if (hay.includes(q)) return true;
        if (tokens.length === 0) return false;
        return tokens.some((tok) => hay.includes(tok));
      }
      return true;
    });
  }

  static async getById(id: string): Promise<GovernmentScheme | null> {
    assertFirestoreForProduction("SchemeRepository.getById");
    const cachedFirestore = await this.loadAllFirestoreSchemes();
    if (cachedFirestore !== null) {
      return cachedFirestore.find((s) => s.id === id) || null;
    }
    return inMemorySchemes.find((s) => s.id === id) || null;
  }

  static async getBySlug(slug: string, onlyPublished = false): Promise<GovernmentScheme | null> {
    assertFirestoreForProduction("SchemeRepository.getBySlug");
    const cachedFirestore = await this.loadAllFirestoreSchemes();
    const found =
      cachedFirestore !== null
        ? cachedFirestore.find((s) => s.slug === slug) || null
        : inMemorySchemes.find((s) => s.slug === slug) || null;
    if (found && onlyPublished && found.status !== "published") {
      return null;
    }
    return found;
  }

  static async create(
    data: Omit<GovernmentScheme, "id">,
    adminEmail = "system",
    adminId = "system"
  ): Promise<GovernmentScheme> {
    assertFirestoreForProduction("SchemeRepository.create");
    const id = "sch-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newScheme: GovernmentScheme = stripUndefined({ ...data, id });

    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("schemes").doc(id).set(newScheme),
          "SchemeRepository.create"
        );
        await markCollectionInitialized("schemes");
      } catch (err) {
        handleFirestoreError("SchemeRepository.create", err);
      }
    }
    this.invalidateCache();
    inMemorySchemes.unshift(newScheme);

    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "CREATE",
      collectionName: "schemes",
      documentId: id,
      newVersion: newScheme,
      details: `Created scheme: ${newScheme.title_en}`,
      actionResult: "SUCCESS",
    });

    return newScheme;
  }

  static async update(
    id: string,
    data: Partial<GovernmentScheme>,
    adminEmail = "system",
    adminId = "system"
  ): Promise<GovernmentScheme | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updated = stripUndefined({ ...existing, ...data, id });
    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("schemes").doc(id).set(updated, { merge: true }),
          "SchemeRepository.update"
        );
        await markCollectionInitialized("schemes");
      } catch (err) {
        handleFirestoreError("SchemeRepository.update", err);
      }
    }
    this.invalidateCache();
    inMemorySchemes = inMemorySchemes.map((s) => (s.id === id ? updated : s));

    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "UPDATE",
      collectionName: "schemes",
      documentId: id,
      previousVersion: existing,
      newVersion: updated,
      details: `Updated scheme: ${updated.title_en}`,
      actionResult: "SUCCESS",
    });

    return updated;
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
          dbDelete.collection("schemes").doc(id).delete(),
          "SchemeRepository.delete"
        );
        await markCollectionInitialized("schemes");
      } catch (err) {
        handleFirestoreError("SchemeRepository.delete", err);
      }
    }
    this.invalidateCache();
    inMemorySchemes = inMemorySchemes.filter((s) => s.id !== id);

    await AuditRepository.log({
      adminId,
      adminEmail,
      actionType: "DELETE",
      collectionName: "schemes",
      documentId: id,
      previousVersion: existing,
      details: `Deleted scheme: ${existing.title_en}`,
      actionResult: "SUCCESS",
    });

    return true;
  }
}
