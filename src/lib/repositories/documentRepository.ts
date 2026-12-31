import crypto from "node:crypto";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

export interface DocumentRecord {
  id: string;
  name_en: string;
  name_ta: string;
  type: string;
  formats: string;
  max_size_kb: number;
  description_en?: string;
  description_ta?: string;
  issuing_authority?: string;
}

const DEFAULT_DOCUMENTS: DocumentRecord[] = [
  { id: "doc-aadhaar", name_en: "Aadhaar Card", name_ta: "ஆதார் அட்டை", type: "Proof of Identity & Address", formats: "PDF, JPEG", max_size_kb: 200 },
  { id: "doc-ration", name_en: "Smart Ration Card", name_ta: "ஸ்மார்ட் குடும்ப அட்டை", type: "Proof of Family", formats: "PDF, JPEG", max_size_kb: 200 },
  { id: "doc-salary", name_en: "Salary Slip / Employer Letter", name_ta: "சம்பள ரசீது", type: "Proof of Income", formats: "PDF", max_size_kb: 200 },
  { id: "doc-tc", name_en: "Transfer Certificate (TC)", name_ta: "மாற்றுச் சான்றிதழ்", type: "Educational Record", formats: "PDF, JPEG", max_size_kb: 200 },
  { id: "doc-patta", name_en: "Patta / Chitta Extract", name_ta: "பட்டா / சிட்டா நகல்", type: "Land Ownership Record", formats: "PDF", max_size_kb: 200 },
  { id: "doc-photo", name_en: "Passport Photo", name_ta: "பாஸ்போர்ட் அளவு புகைப்படம்", type: "Biometric Photo", formats: "JPEG", max_size_kb: 50 },
];

let inMemoryDocuments = [...DEFAULT_DOCUMENTS];

export class DocumentRepository {
  static async list(): Promise<DocumentRecord[]> {
    assertFirestoreForProduction("DocumentRepository.list");
    const db = getActiveAdminDb();
    if (db) {
      try {
        const [snap, initialized] = await Promise.all([
          withDevFirestoreTimeout(db.collection("documents").get(), "DocumentRepository.list"),
          isCollectionInitialized("documents"),
        ]);
        if (!snap.empty || initialized) {
          return snap.docs.map((d) => d.data() as DocumentRecord);
        }
      } catch (err) {
        handleFirestoreError("DocumentRepository.list", err);
      }
    }
    return inMemoryDocuments;
  }

  static async getById(id: string): Promise<DocumentRecord | null> {
    const all = await this.list();
    return all.find((d) => d.id === id) || null;
  }

  static async create(data: Omit<DocumentRecord, "id">): Promise<DocumentRecord> {
    assertFirestoreForProduction("DocumentRepository.create");
    const id = "doc-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newDoc: DocumentRecord = stripUndefined({ ...data, id });
    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("documents").doc(id).set(newDoc),
          "DocumentRepository.create"
        );
        await markCollectionInitialized("documents");
      } catch (err) {
        handleFirestoreError("DocumentRepository.create", err);
      }
    }
    inMemoryDocuments.push(newDoc);
    return newDoc;
  }

  static async update(id: string, data: Partial<DocumentRecord>): Promise<DocumentRecord | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    const updated = stripUndefined({ ...existing, ...data, id });
    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("documents").doc(id).set(updated, { merge: true }),
          "DocumentRepository.update"
        );
        await markCollectionInitialized("documents");
      } catch (err) {
        handleFirestoreError("DocumentRepository.update", err);
      }
    }
    inMemoryDocuments = inMemoryDocuments.map((d) => (d.id === id ? updated : d));
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    assertFirestoreForProduction("DocumentRepository.delete");
    const dbDelete = getActiveAdminDb();
    if (dbDelete) {
      try {
        await withDevFirestoreTimeout(
          dbDelete.collection("documents").doc(id).delete(),
          "DocumentRepository.delete"
        );
        await markCollectionInitialized("documents");
      } catch (err) {
        handleFirestoreError("DocumentRepository.delete", err);
      }
    }
    inMemoryDocuments = inMemoryDocuments.filter((d) => d.id !== id);
    return true;
  }
}
