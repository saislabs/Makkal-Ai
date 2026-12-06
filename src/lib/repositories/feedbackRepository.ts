import crypto from "node:crypto";
import { adminDb } from "@/lib/firebase/admin";
import type { CitizenFeedback } from "@/data/mock";
import {
  assertFirestoreForProduction,
  handleFirestoreError,
  markCollectionInitialized,
  stripUndefined,
} from "./firestore-helpers";

let inMemoryFeedback: CitizenFeedback[] = [];

export class FeedbackRepository {
  static async list(): Promise<CitizenFeedback[]> {
    assertFirestoreForProduction("FeedbackRepository.list");
    if (adminDb) {
      try {
        const snap = await adminDb.collection("feedback").orderBy("date", "desc").get();
        return snap.docs.map((d) => d.data() as CitizenFeedback);
      } catch (err) {
        handleFirestoreError("FeedbackRepository.list", err);
      }
    }
    return inMemoryFeedback;
  }

  static async getById(id: string): Promise<CitizenFeedback | null> {
    assertFirestoreForProduction("FeedbackRepository.getById");
    if (adminDb) {
      try {
        const doc = await adminDb.collection("feedback").doc(id).get();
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

    if (adminDb) {
      await adminDb.collection("feedback").doc(id).set(newFb);
      await markCollectionInitialized("feedback");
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
    if (adminDb) {
      await adminDb.collection("feedback").doc(id).set({ status }, { merge: true });
    }
    inMemoryFeedback = inMemoryFeedback.map((f) => (f.id === id ? updated : f));
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    const existing = await this.getById(id);
    if (!existing) return false;

    if (adminDb) {
      await adminDb.collection("feedback").doc(id).delete();
    }
    inMemoryFeedback = inMemoryFeedback.filter((f) => f.id !== id);
    return true;
  }
}
