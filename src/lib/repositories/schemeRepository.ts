import crypto from "node:crypto";
import { adminDb } from "@/lib/firebase/admin";
import { GovernmentScheme } from "@/types/service";
import { SCHEMES_DATA } from "@/data/mock";
import { AuditRepository } from "./auditRepository";
import {
  assertFirestoreForProduction,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
} from "./firestore-helpers";

let inMemorySchemes: GovernmentScheme[] = [...SCHEMES_DATA];

export class SchemeRepository {
  static async list(
    search?: string,
    department?: string,
    onlyPublished = false
  ): Promise<GovernmentScheme[]> {
    assertFirestoreForProduction("SchemeRepository.list");
    let all = [...inMemorySchemes];

    if (adminDb) {
      try {
        const [snap, initialized] = await Promise.all([
          adminDb.collection("schemes").get(),
          isCollectionInitialized("schemes"),
        ]);
        if (!snap.empty || initialized) {
          all = snap.docs.map((d) => d.data() as GovernmentScheme);
        }
      } catch (err) {
        handleFirestoreError("SchemeRepository.list", err);
      }
    }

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
    if (adminDb) {
      try {
        const [doc, probe, initialized] = await Promise.all([
          adminDb.collection("schemes").doc(id).get(),
          adminDb.collection("schemes").limit(1).get(),
          isCollectionInitialized("schemes"),
        ]);
        if (doc.exists) return doc.data() as GovernmentScheme;
        if (!probe.empty || initialized) return null;
      } catch (err) {
        handleFirestoreError("SchemeRepository.getById", err);
      }
    }
    return inMemorySchemes.find((s) => s.id === id) || null;
  }

  static async getBySlug(slug: string, onlyPublished = false): Promise<GovernmentScheme | null> {
    assertFirestoreForProduction("SchemeRepository.getBySlug");
    let found: GovernmentScheme | null = null;
    if (adminDb) {
      try {
        const [snap, probe, initialized] = await Promise.all([
          adminDb.collection("schemes").where("slug", "==", slug).limit(1).get(),
          adminDb.collection("schemes").limit(1).get(),
          isCollectionInitialized("schemes"),
        ]);
        if (!snap.empty) {
          found = snap.docs[0].data() as GovernmentScheme;
        } else if (!probe.empty || initialized) {
          return null;
        }
      } catch (err) {
        handleFirestoreError("SchemeRepository.getBySlug", err);
      }
    }
    if (!found) {
      found = inMemorySchemes.find((s) => s.slug === slug) || null;
    }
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

    if (adminDb) {
      await adminDb.collection("schemes").doc(id).set(newScheme);
      await markCollectionInitialized("schemes");
    }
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
    if (adminDb) {
      await adminDb.collection("schemes").doc(id).set(updated, { merge: true });
      await markCollectionInitialized("schemes");
    }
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

    if (adminDb) {
      await adminDb.collection("schemes").doc(id).delete();
      await markCollectionInitialized("schemes");
    }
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
