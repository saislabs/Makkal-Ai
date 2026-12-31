import crypto from "node:crypto";
import type { CitizenFeedback } from "@/data/mock";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

let inMemoryFeedback: CitizenFeedback[] = [];

export class FeedbackRepository {
  static async list(): Promise<CitizenFeedback[]> {
    assertFirestoreForProduction("FeedbackRepository.list");
    const db = getActiveAdminDb();
    if (db) {
      try {
        const snap = await withDevFirestoreTimeout(
          db.collection("feedback").orderBy("date", "desc").get(),
          "FeedbackRepository.list"
        );
        return snap.docs.map((d) => d.data() as CitizenFeedback);
      } catch (err) {
        handleFirestoreError("FeedbackRepository.list", err);
      }
    }
    return inMemoryFeedback;
  }

  static async getById(id: string): Promise<CitizenFeedback | null> {
    assertFirestoreForProduction("FeedbackRepository.getById");
    const db = getActiveAdminDb();
    if (db) {
      try {
        const doc = await withDevFirestoreTimeout(
          db.collection("feedback").doc(id).get(),
          "FeedbackRepository.getById"
        );
        if (doc.exists) return doc.data() as CitizenFeedback;
        return null;
      } catch (err) {
        handleFirestoreError("FeedbackRepository.getById", err);
      }
    }
    return inMemoryFeedback.find((f) => f.id === id) || null;
  }

  static async create(
    data: Omit<CitizenFeedback, "id" | "date" | "status">
  ): Promise<CitizenFeedback> {
    assertFirestoreForProduction("FeedbackRepository.create");
    const id = "fb-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newFb: CitizenFeedback = stripUndefined({
      ...data,
      id,
      date: new Date().toISOString(),
      status: "pending",
    });

    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("feedback").doc(id).set(newFb),
          "FeedbackRepository.create"
        );
        await markCollectionInitialized("feedback");
      } catch (err) {
        handleFirestoreError("FeedbackRepository.create", err);
      }
    }

    inMemoryFeedback.unshift(newFb);
    return newFb;
  }

  static async updateStatus(
    id: string,
    status: "reviewed" | "pending"
  ): Promise<CitizenFeedback | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updated: CitizenFeedback = { ...existing, status };
    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("feedback").doc(id).set({ status }, { merge: true }),
          "FeedbackRepository.updateStatus"
        );
      } catch (err) {
        handleFirestoreError("FeedbackRepository.updateStatus", err);
      }
    }
    inMemoryFeedback = inMemoryFeedback.map((f) => (f.id === id ? updated : f));
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    const existing = await this.getById(id);
    if (!existing) return false;

    const dbDelete = getActiveAdminDb();
    if (dbDelete) {
      try {
        await withDevFirestoreTimeout(
          dbDelete.collection("feedback").doc(id).delete(),
          "FeedbackRepository.delete"
        );
      } catch (err) {
        handleFirestoreError("FeedbackRepository.delete", err);
      }
    }
    inMemoryFeedback = inMemoryFeedback.filter((f) => f.id !== id);
    return true;
  }
}
