import crypto from "node:crypto";
import { ServiceCategory } from "@/types/service";
import { CATEGORIES } from "@/data/mock";
import { ServiceRepository } from "./serviceRepository";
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

let inMemoryCategories = CATEGORIES.map((c) => ({ ...c, service_count: 0 }));
let firestoreCategoriesCache: { docs: ServiceCategory[]; expiresAt: number } | null = null;

export class CategoryRepository {
  static invalidateCache(): void {
    firestoreCategoriesCache = null;
    invalidateHomePayloadCache();
  }

  static async list(): Promise<ServiceCategory[]> {
    assertFirestoreForProduction("CategoryRepository.list");
    let cats = inMemoryCategories;
    const db = getActiveAdminDb();
    if (db) {
      if (firestoreCategoriesCache && firestoreCategoriesCache.expiresAt > Date.now()) {
        cats = firestoreCategoriesCache.docs;
      } else {
        try {
          const [snap, initialized] = await Promise.all([
            withDevFirestoreTimeout(db.collection("categories").get(), "CategoryRepository.list"),
            isCollectionInitialized("categories"),
          ]);
          if (!snap.empty || initialized) {
            cats = snap.docs.map((d) => d.data() as ServiceCategory);
            firestoreCategoriesCache = { docs: cats, expiresAt: Date.now() + 15_000 };
          }
        } catch (err) {
          handleFirestoreError("CategoryRepository.list", err);
        }
      }
    }

    const { services } = await ServiceRepository.list({ onlyPublished: true, pageSize: 1000 });
    return cats.map((cat) => {
      const count =
        cat.id === "services"
          ? services.length
          : services.filter((s) => s.category_id === cat.id).length;
      return { ...cat, service_count: count };
    });
  }

  static async getById(id: string): Promise<ServiceCategory | null> {
    const all = await this.list();
    return all.find((c) => c.id === id) || null;
  }

  static async create(data: Omit<ServiceCategory, "id">): Promise<ServiceCategory> {
    assertFirestoreForProduction("CategoryRepository.create");
    const id = data.slug || "cat-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newCat: ServiceCategory = stripUndefined({ ...data, id });
    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("categories").doc(id).set(newCat),
          "CategoryRepository.create"
        );
        await markCollectionInitialized("categories");
      } catch (err) {
        handleFirestoreError("CategoryRepository.create", err);
      }
    }
    inMemoryCategories.push(newCat);
    this.invalidateCache();
    return newCat;
  }

  static async update(id: string, data: Partial<ServiceCategory>): Promise<ServiceCategory | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    const updated = stripUndefined({ ...existing, ...data, id });
    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("categories").doc(id).set(updated, { merge: true }),
          "CategoryRepository.update"
        );
        await markCollectionInitialized("categories");
      } catch (err) {
        handleFirestoreError("CategoryRepository.update", err);
      }
    }
    inMemoryCategories = inMemoryCategories.map((c) => (c.id === id ? updated : c));
    this.invalidateCache();
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    assertFirestoreForProduction("CategoryRepository.delete");
    const dbDelete = getActiveAdminDb();
    if (dbDelete) {
      try {
        await withDevFirestoreTimeout(
          dbDelete.collection("categories").doc(id).delete(),
          "CategoryRepository.delete"
        );
        await markCollectionInitialized("categories");
      } catch (err) {
        handleFirestoreError("CategoryRepository.delete", err);
      }
    }
    inMemoryCategories = inMemoryCategories.filter((c) => c.id !== id);
    this.invalidateCache();
    return true;
  }
}
