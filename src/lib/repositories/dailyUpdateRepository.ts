import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { DailyUpdateCategory, DailyUpdateRecord } from "@/types/daily-update";
import { AuditRepository } from "./auditRepository";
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

const INITIAL_DAILY_UPDATES: DailyUpdateRecord[] = [
  {
    id: "upd-seed-001",
    category: "daily_update",
    title_en: "Kalaignar Magalir Urimai Thittam – Aadhaar & Bank Passbook Verification Open",
    title_ta: "கலைஞர் மகளிர் உரிமைத் திட்டம் – ஆதார் & வங்கி கணக்கு சரிபார்ப்பு",
    summary_en:
      "Citizens awaiting monthly ₹1,000 benefit can verify Aadhaar-bank NPCI seeding status and submit appeal checks via nearby e-Sevai / CSC slots.",
    summary_ta:
      "மாதம் ₹1,000 உரிமைத் தொகை பெற ஆதார்-வங்கி NPCI இணைப்பு நிலையை சரிபார்த்து அருகிலுள்ள CSC மையம் வழியாக விண்ணப்பிக்கலாம்.",
    district: "All Tamil Nadu",
    actionLabel_en: "Check Eligibility & Book Slot",
    actionLabel_ta: "தகுதி சரிபார்க்க & ஸ்லாட் முன்பதிவு",
    actionUrl: "/schemes/kalaignar-magalir-urimai-thittam",
    isPinned: true,
    isPublished: true,
    createdBy: "MAKKAL AI Admin",
    createdAt: "2026-12-30T08:00:00.000Z",
    updatedAt: "2026-12-30T08:00:00.000Z",
  },
  {
    id: "upd-seed-002",
    category: "opportunity_radar",
    title_en: "TNPSC Group IV & VAO Combined Recruitment Alert",
    title_ta: "TNPSC குரூப் 4 மற்றும் VAO தேர்வு அறிவிப்பு",
    summary_en:
      "Check SSLC/10th qualification requirements, age relaxation rules, and required community/nativity certificates before applying on tnpsc.gov.in.",
    summary_ta:
      "10-ஆம் வகுப்பு தகுதி, வயது வரம்பு மற்றும் தேவையான சாதி/இருப்பிட சான்றிதழ்களை முன்பே தயார் செய்யுங்கள்.",
    district: "All Tamil Nadu",
    deadlineDate: "2027-01-31",
    actionLabel_en: "View Govt Jobs Portal",
    actionLabel_ta: "அரசு வேலைகள் பார்க்க",
    actionUrl: "/en/jobs",
    isPinned: true,
    isPublished: true,
    createdBy: "MAKKAL AI Admin",
    createdAt: "2026-12-30T07:30:00.000Z",
    updatedAt: "2026-12-30T07:30:00.000Z",
  },
  {
    id: "upd-seed-003",
    category: "scam_alert",
    title_en: "Safety Warning: Beware of Fake WhatsApp APK & Free Ration Update Links",
    title_ta: "எச்சரிக்கை: போலி WhatsApp APK மற்றும் இலவச உதவித் தொகை லிங்குகளை நம்பாதீர்கள்",
    summary_en:
      "Government of Tamil Nadu portals always end in .tn.gov.in or .gov.in. Never share OTPs or install unknown APK files claiming instant welfare payouts.",
    summary_ta:
      "தமிழ்நாடு அரசு இணையதளங்கள் .tn.gov.in அல்லது .gov.in என முடியும். OTP பகிரவோ போலி APK கோப்புகளை நிறுவவோ வேண்டாம்.",
    district: "All Tamil Nadu",
    actionLabel_en: "Verify Official Portals",
    actionLabel_ta: "அதிகாரப்பூர்வ தளங்களை அறிய",
    actionUrl: "/services",
    isPinned: true,
    isPublished: true,
    createdBy: "MAKKAL AI Admin",
    createdAt: "2026-12-30T07:00:00.000Z",
    updatedAt: "2026-12-30T07:00:00.000Z",
  },
  {
    id: "upd-seed-004",
    category: "smart_reminder",
    title_en: "Post-Matric Scholarship & Income Certificate Renewal Window",
    title_ta: "மாணவர் கல்வி உதவித்தொகை & வருமானச் சான்றிதழ் புதுப்பிப்பு கடைசி தேதி",
    summary_en:
      "College & school students applying for BC/MBC/SC/ST scholarships should ensure a valid recent Income Certificate is ready before deadline.",
    summary_ta:
      "கல்வி உதவித்தொகைக்கு விண்ணப்பிக்கும் மாணவர்கள் புதிய வருமானச் சான்றிதழை கடைசி தேதிக்குள் தயார் செய்யுங்கள்.",
    district: "All Tamil Nadu",
    deadlineDate: "2027-01-15",
    actionLabel_en: "Prepare Income Certificate",
    actionLabel_ta: "வருமானச் சான்றிதழ் ஆவணங்கள்",
    actionUrl: "/services/income-certificate",
    isPinned: true,
    isPublished: true,
    createdBy: "MAKKAL AI Admin",
    createdAt: "2026-12-30T06:30:00.000Z",
    updatedAt: "2026-12-30T06:30:00.000Z",
  },
  {
    id: "upd-seed-005",
    category: "my_district",
    title_en: "Chennai, Vellore, Tiruvannamalai & Coimbatore CSC Online Slots Open Today",
    title_ta: "சென்னை, வேலூர், திருவண்ணாமலை & கோவை CSC ஆன்லைன் ஸ்லாட் முன்பதிவு தொடக்கம்",
    summary_en:
      "Book free 5-minute held online CSC slots with verified local centers and track your live wait duration directly on MAKKAL AI.",
    summary_ta:
      "அங்கீகரிக்கப்பட்ட உள்ளூர் CSC மையங்களில் ₹0 கட்டணத்தில் ஆன்லைன் ஸ்லாட் முன்பதிவு செய்து நேரடி நிலையை கண்காணிக்கலாம்.",
    district: "All Tamil Nadu",
    actionLabel_en: "Book Online CSC Slot",
    actionLabel_ta: "CSC ஸ்லாட் முன்பதிவு செய்க",
    actionUrl: "/book",
    isPinned: true,
    isPublished: true,
    createdBy: "MAKKAL AI Admin",
    createdAt: "2026-12-30T06:00:00.000Z",
    updatedAt: "2026-12-30T06:00:00.000Z",
  },
];

const globalForDaily = globalThis as unknown as {
  __makkalDailyUpdatesCache?: DailyUpdateRecord[];
};

function readDiskUpdates(): DailyUpdateRecord[] {
  if (globalForDaily.__makkalDailyUpdatesCache) {
    return globalForDaily.__makkalDailyUpdatesCache;
  }
  try {
    if (fs.existsSync(UPDATES_FILE)) {
      const raw = fs.readFileSync(UPDATES_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        globalForDaily.__makkalDailyUpdatesCache = parsed as DailyUpdateRecord[];
        return globalForDaily.__makkalDailyUpdatesCache;
      }
    }
  } catch {
    // Fallback to initial seed below
  }

  const seeded = INITIAL_DAILY_UPDATES.map((item) => ({ ...item }));
  writeDiskUpdates(seeded);
  return seeded;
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
    try {
      const snap = await withDevFirestoreTimeout(
        db.collection("dailyUpdates").get(),
        "DailyUpdateRepository.loadAllFromDb"
      );
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as DailyUpdateRecord);
      }
      const initialized = await isCollectionInitialized("dailyUpdates");
      if (initialized) return [];

      const batch = db.batch();
      for (const item of INITIAL_DAILY_UPDATES) {
        batch.set(db.collection("dailyUpdates").doc(item.id), stripUndefined(item));
      }
      await withDevFirestoreTimeout(batch.commit(), "DailyUpdateRepository.seed");
      await markCollectionInitialized("dailyUpdates");
      return INITIAL_DAILY_UPDATES.map((item) => ({ ...item }));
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
