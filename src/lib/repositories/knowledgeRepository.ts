import crypto from "node:crypto";
import { SUGGESTED_QUESTIONS } from "@/data/mock";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";

export interface KnowledgeRecord {
  id: string;
  query_pattern: string;
  answer_ta: string;
  answer_en: string;
  language: "Tamil" | "English" | "Bilingual";
  related_service: string;
  source_reference: string;
  official_url: string;
  verification_status: "published" | "pending_verification" | "archived";
  last_updated: string;
}

const INITIAL_KNOWLEDGE_RECORDS: KnowledgeRecord[] = [
  {
    id: "kb-001",
    query_pattern: "வருமானச் சான்றிதழ் பெறுவது எப்படி?",
    answer_ta: "வருமானச் சான்றிதழ் பெற tnesevai.tn.gov.in தளத்தில் அல்லது இ-சேவை மையத்தில் விண்ணப்பிக்கலாம். தேவையான ஆவணங்கள்: ஆதார் அட்டை, குடும்ப அட்டை, சம்பள ரசீது. கட்டணம் ₹60.",
    answer_en: "To obtain an Income Certificate, apply via tnesevai.tn.gov.in or visit your nearest e-Sevai centre. Required documents: Aadhaar, Smart Ration Card, Salary slip. Fee is ₹60.",
    language: "Bilingual",
    related_service: "income-certificate",
    source_reference: "Revenue Department G.O. Ms 132",
    official_url: "https://www.tnesevai.tn.gov.in",
    verification_status: "published",
    last_updated: "16 Apr 2025",
  },
  {
    id: "kb-002",
    query_pattern: "கலைஞர் மகளிர் உரிமைத் திட்டம் தகுதி என்ன?",
    answer_ta: "குடும்பத் தலைவியாக ஸ்மார்ட் கார்டில் பெயர் இருத்தல், ஆண்டு வருமானம் ₹2.5 லட்சத்திற்குள், 5 ஏக்கர் நன்செய் அல்லது 10 ஏக்கர் புன்செய் நிலத்திற்குள், ஆண்டு மின் நுகர்வு 3,600 யூனிட்டுகளுக்குள் இருத்தல் வேண்டும். மாதம் ₹1,000 வழங்கப்படும்.",
    answer_en: "Eligibility for Kalaignar Magalir Urimai Thittam: Woman named head of family in Smart Card, annual income < ₹2.5 Lakhs, land < 5 acres wetland or 10 acres dryland, electricity < 3600 units. Benefit is ₹1,000/month.",
    language: "Bilingual",
    related_service: "kalaignar-magalir-urimai-thittam",
    source_reference: "Special Programme Dept G.O. 49",
    official_url: "https://kmut.tn.gov.in",
    verification_status: "published",
    last_updated: "16 Apr 2025",
  },
  {
    id: "kb-003",
    query_pattern: "ஆதார் முகவரி மாற்றம் மற்றும் பயோமெட்ரிக் புதுப்பித்தல்",
    answer_ta: "5 மற்றும் 15 வயதில் கட்டாய பயோமெட்ரிக் புதுப்பித்தல் (MBU) முற்றிலும் இலவசம். முகவரி மாற்றம் myaadhaar.uidai.gov.in தளத்தில் ₹50 கட்டணத்தில் செய்யலாம்.",
    answer_en: "Mandatory biometric update at ages 5 & 15 is free. Address update can be completed online at myaadhaar.uidai.gov.in for ₹50 with valid proof.",
    language: "Bilingual",
    related_service: "aadhaar-services",
    source_reference: "UIDAI Regulations",
    official_url: "https://myaadhaar.uidai.gov.in",
    verification_status: "published",
    last_updated: "16 Apr 2025",
  },
];

let inMemoryKnowledge = [...INITIAL_KNOWLEDGE_RECORDS];

export class KnowledgeRepository {
  static async list(): Promise<KnowledgeRecord[]> {
    assertFirestoreForProduction("KnowledgeRepository.list");
    const db = getActiveAdminDb();
    if (db) {
      try {
        const [snap, initialized] = await Promise.all([
          withDevFirestoreTimeout(db.collection("knowledgeBase").get(), "KnowledgeRepository.list"),
          isCollectionInitialized("knowledgeBase"),
        ]);
        if (!snap.empty || initialized) {
          return snap.docs.map((d) => d.data() as KnowledgeRecord);
        }
      } catch (err) {
        handleFirestoreError("KnowledgeRepository.list", err);
      }
    }
    return inMemoryKnowledge;
  }

  static async findRelevant(query: string): Promise<KnowledgeRecord[]> {
    const all = await this.list();
    const q = query.trim().toLowerCase();
    const stop = new Set([
      "the", "and", "for", "with", "from", "into", "about", "how", "what", "when", "where",
      "which", "who", "can", "get", "apply", "online", "offline", "card", "certificate",
      "scheme", "schemes", "service", "services", "tamil", "nadu", "government", "govt",
      "thittam", "epdi", "eppadi", "enna", "venum", "yaru", "யாரு", "எப்படி", "என்ன", "குறித்து",
      "சான்றிதழ்", "திட்டம்", "சேவை", "விண்ணப்பிக்க",
    ]);
    const tokens = q.split(/[\s,?.!()]+/).filter((t) => t.length >= 3 && !stop.has(t));
    if (!q || tokens.length === 0) return [];

    return all.filter((k) => {
      if (k.verification_status !== "published") return false;
      const hay = `${k.query_pattern} ${k.related_service} ${k.answer_ta} ${k.answer_en}`.toLowerCase();
      if (hay.includes(q)) return true;
      return tokens.some((tok) => {
        if (/^[a-z0-9-]+$/i.test(tok)) {
          const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(hay);
        }
        return hay.includes(tok);
      });
    });
  }

  static async match(query: string): Promise<KnowledgeRecord | null> {
    const relevant = await this.findRelevant(query);
    return relevant.length > 0 ? relevant[0] : null;
  }

  static async getById(id: string): Promise<KnowledgeRecord | null> {
    assertFirestoreForProduction("KnowledgeRepository.getById");
    const dbById = getActiveAdminDb();
    if (dbById) {
      try {
        const [doc, probe, initialized] = await Promise.all([
          withDevFirestoreTimeout(
            dbById.collection("knowledgeBase").doc(id).get(),
            "KnowledgeRepository.getById"
          ),
          withDevFirestoreTimeout(
            dbById.collection("knowledgeBase").limit(1).get(),
            "KnowledgeRepository.getById.probe"
          ),
          isCollectionInitialized("knowledgeBase"),
        ]);
        if (doc.exists) return doc.data() as KnowledgeRecord;
        if (!probe.empty || initialized) return null;
      } catch (err) {
        handleFirestoreError("KnowledgeRepository.getById", err);
      }
    }
    return inMemoryKnowledge.find((k) => k.id === id) || null;
  }

  static async create(data: Omit<KnowledgeRecord, "id">): Promise<KnowledgeRecord> {
    assertFirestoreForProduction("KnowledgeRepository.create");
    const id = "kb-" + Date.now() + "-" + crypto.randomUUID().slice(0, 6);
    const newRecord: KnowledgeRecord = stripUndefined({ ...data, id });
    const dbCreate = getActiveAdminDb();
    if (dbCreate) {
      try {
        await withDevFirestoreTimeout(
          dbCreate.collection("knowledgeBase").doc(id).set(newRecord),
          "KnowledgeRepository.create"
        );
        await markCollectionInitialized("knowledgeBase");
      } catch (err) {
        handleFirestoreError("KnowledgeRepository.create", err);
      }
    }
    inMemoryKnowledge.unshift(newRecord);
    return newRecord;
  }

  static async update(id: string, data: Partial<KnowledgeRecord>): Promise<KnowledgeRecord | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updated: KnowledgeRecord = stripUndefined({ ...existing, ...data, id });
    const dbUpdate = getActiveAdminDb();
    if (dbUpdate) {
      try {
        await withDevFirestoreTimeout(
          dbUpdate.collection("knowledgeBase").doc(id).set(updated, { merge: true }),
          "KnowledgeRepository.update"
        );
        await markCollectionInitialized("knowledgeBase");
      } catch (err) {
        handleFirestoreError("KnowledgeRepository.update", err);
      }
    }
    inMemoryKnowledge = inMemoryKnowledge.map((k) => (k.id === id ? updated : k));
    return updated;
  }

  static async delete(id: string): Promise<boolean> {
    const existing = await this.getById(id);
    if (!existing) return false;

    const dbDelete = getActiveAdminDb();
    if (dbDelete) {
      try {
        await withDevFirestoreTimeout(
          dbDelete.collection("knowledgeBase").doc(id).delete(),
          "KnowledgeRepository.delete"
        );
        await markCollectionInitialized("knowledgeBase");
      } catch (err) {
        handleFirestoreError("KnowledgeRepository.delete", err);
      }
    }
    inMemoryKnowledge = inMemoryKnowledge.filter((k) => k.id !== id);
    return true;
  }
}
