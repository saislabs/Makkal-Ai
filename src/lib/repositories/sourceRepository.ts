import crypto from "node:crypto";
import { adminDb } from "@/lib/firebase/admin";
import { GovernmentSource, GOVERNMENT_SOURCES } from "@/data/mock";
import { ServiceRepository } from "./serviceRepository";
import {
  assertFirestoreForProduction,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
} from "./firestore-helpers";

let inMemorySources = GOVERNMENT_SOURCES.map((s) => ({ ...s, verified_services_count: 0 }));

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export class SourceRepository {
  static async list(): Promise<GovernmentSource[]> {
    assertFirestoreForProduction("SourceRepository.list");
    let sources = inMemorySources;
    if (adminDb) {
      try {
        const [snap, initialized] = await Promise.all([
          adminDb.collection("governmentSources").get(),
          isCollectionInitialized("governmentSources"),
        ]);
        if (!snap.empty || initialized) {
          sources = snap.docs.map((d) => d.data() as GovernmentSource);
        }
      } catch (err) {
        handleFirestoreError("SourceRepository.list", err);
      }
    }

    const { services } = await ServiceRepository.list({ onlyPublished: true, pageSize: 1000 });
    return sources.map((src) => {
      const srcHost = getHostname(src.official_url);
      const count = services.filter((srv) => {
        const srvHost = getHostname(srv.official_url);
        return (srcHost && srvHost === srcHost) || srv.department_en === src.department;
      }).length;
      return { ...src, verified_services_count: count };
    });
  }

  static async getById(id: string): Promise<GovernmentSource | null> {
    const all = await this.list();
    return all.find((s) => s.id === id) || null;
  }

  static async create(data: Omit<GovernmentSource, "id">): Promise<GovernmentSource> {
    assertFirestoreForProduction("SourceRepository.create");
    const id = "src-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newSource: GovernmentSource = stripUndefined({ ...data, id });
    if (adminDb) {
      await adminDb.collection("governmentSources").doc(id).set(newSource);
      await markCollectionInitialized("governmentSources");
    }
    inMemorySources.push(newSource);
    return newSource;
  }

  static async update(id: string, data: Partial<GovernmentSource>): Promise<GovernmentSource | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    const updated = stripUndefined({ ...existing, ...data, id });
    if (adminDb) {
      await adminDb.collection("governmentSources").doc(id).set(updated, { merge: true });
      await markCollectionInitialized("governmentSources");
    }
    inMemorySources = inMemorySources.map((s) => (s.id === id ? updated : s));
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    assertFirestoreForProduction("SourceRepository.delete");
    if (adminDb) {
      await adminDb.collection("governmentSources").doc(id).delete();
      await markCollectionInitialized("governmentSources");
    }
    inMemorySources = inMemorySources.filter((s) => s.id !== id);
    return true;
  }
}
