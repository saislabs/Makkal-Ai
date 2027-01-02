import crypto from "node:crypto";
import {
  BookingMode,
  BookingSource,
  BookingStatus,
  CscApprovalStatus,
  CscBooking,
  CscCenter,
  CscQueueAnalytics,
  DateAvailabilitySummary,
  PublicCscCenter,
  SLOT_HOLD_DURATION_MS,
  SlotHold,
} from "@/types/csc";
import {
  getEffectiveCenterSlotGroups,
  getNowIST,
  isTimeSlotPassedIST,
  parseTimeSlotMinutes,
} from "@/lib/utils/slot-timing";
import { buildInitialCscBookings, INITIAL_CSC_CENTERS } from "@/lib/data/csc-centers";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import {
  assertFirestoreForProduction,
  getActiveAdminDb,
  handleFirestoreError,
  isCollectionInitialized,
  markCollectionInitialized,
  stripUndefined,
  withDevFirestoreTimeout,
} from "./firestore-helpers";
import { AuditRepository } from "./auditRepository";
import { invalidateHomePayloadCache } from "@/lib/services/home-payload";

const CSC_CACHE_TTL_MS = 12_000;
const globalForCsc = globalThis as unknown as {
  __makkalCscCenters?: CscCenter[];
  __makkalCscBookings?: CscBooking[];
  __makkalSlotHolds?: Map<string, SlotHold>;
  __makkalCscCentersDbCache?: { docs: CscCenter[]; expiresAt: number };
  __makkalCscBookingsDbCache?: { docs: CscBooking[]; expiresAt: number };
  __makkalCscCentersInflight?: Promise<CscCenter[] | null> | null;
  __makkalCscBookingsInflight?: Promise<CscBooking[] | null> | null;
};

function getMemHolds(): Map<string, SlotHold> {
  if (!globalForCsc.__makkalSlotHolds) {
    globalForCsc.__makkalSlotHolds = new Map();
  }
  const now = Date.now();
  for (const [k, v] of globalForCsc.__makkalSlotHolds.entries()) {
    if (v.expiresAt <= now) {
      globalForCsc.__makkalSlotHolds.delete(k);
    }
  }
  return globalForCsc.__makkalSlotHolds;
}

function makeSlotKey(
  centerId: string,
  bookingDate: string,
  timeSlot: string,
  seatLabel: string,
  mode: BookingMode
): string {
  return `${centerId}|${bookingDate}|${timeSlot}|${seatLabel.toUpperCase()}|${mode}`;
}

function getMemCenters(): CscCenter[] {
  if (!globalForCsc.__makkalCscCenters) {
    globalForCsc.__makkalCscCenters = INITIAL_CSC_CENTERS.map((c) => ({ ...c }));
  }
  return globalForCsc.__makkalCscCenters;
}

function getMemBookings(): CscBooking[] {
  if (!globalForCsc.__makkalCscBookings) {
    globalForCsc.__makkalCscBookings = buildInitialCscBookings();
  }
  return globalForCsc.__makkalCscBookings;
}

const ACTIVE_SEAT_STATUSES = new Set<BookingStatus>([
  "pending_approval",
  "approved",
  "checked_in",
  "in_progress",
  "completed",
]);

function sanitizePublicCenter(c: CscCenter): PublicCscCenter {
  const { passwordHash: _pw, email: _em, ...pub } = c;
  return pub;
}

function sanitizeSafeCenter(c: CscCenter): Omit<CscCenter, "passwordHash"> {
  const { passwordHash: _pw, ...safe } = c;
  return safe;
}

function generateTicketCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return `TKT-TN-${num}`;
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) return "****";
  return `${"*".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export class CscRepository {
  static invalidateCentersCache(): void {
    globalForCsc.__makkalCscCentersDbCache = undefined;
    globalForCsc.__makkalCscCentersInflight = null;
    invalidateHomePayloadCache();
  }

  static invalidateBookingsCache(): void {
    globalForCsc.__makkalCscBookingsDbCache = undefined;
    globalForCsc.__makkalCscBookingsInflight = null;
  }

  private static async loadCentersFromDb(): Promise<CscCenter[] | null> {
    const db = getActiveAdminDb();
    if (!db) return null;
    const cached = globalForCsc.__makkalCscCentersDbCache;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.docs;
    }
    if (globalForCsc.__makkalCscCentersInflight) {
      return globalForCsc.__makkalCscCentersInflight;
    }
    globalForCsc.__makkalCscCentersInflight = (async () => {
      try {
        const snap = await withDevFirestoreTimeout(
          db.collection("cscCenters").get(),
          "CscRepository.loadCentersFromDb"
        );
        if (!snap.empty) {
          const docs = snap.docs.map((d) => d.data() as CscCenter);
          globalForCsc.__makkalCscCentersDbCache = { docs, expiresAt: Date.now() + CSC_CACHE_TTL_MS };
          return docs;
        }
        const initialized = await isCollectionInitialized("cscCenters");
        if (!initialized) {
          await markCollectionInitialized("cscCenters");
        }
        globalForCsc.__makkalCscCentersDbCache = { docs: [], expiresAt: Date.now() + CSC_CACHE_TTL_MS };
        return [];
      } catch (err) {
        handleFirestoreError("CscRepository.loadCentersFromDb", err);
        return null;
      } finally {
        globalForCsc.__makkalCscCentersInflight = null;
      }
    })();
    return globalForCsc.__makkalCscCentersInflight;
  }

  private static async loadBookingsFromDb(): Promise<CscBooking[] | null> {
    const db = getActiveAdminDb();
    if (!db) return null;
    const cached = globalForCsc.__makkalCscBookingsDbCache;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.docs;
    }
    if (globalForCsc.__makkalCscBookingsInflight) {
      return globalForCsc.__makkalCscBookingsInflight;
    }
    globalForCsc.__makkalCscBookingsInflight = (async () => {
      try {
        const snap = await withDevFirestoreTimeout(
          db.collection("cscBookings").get(),
          "CscRepository.loadBookingsFromDb"
        );
        if (!snap.empty) {
          const docs = snap.docs.map((d) => d.data() as CscBooking);
          globalForCsc.__makkalCscBookingsDbCache = { docs, expiresAt: Date.now() + CSC_CACHE_TTL_MS };
          return docs;
        }
        const initialized = await isCollectionInitialized("cscBookings");
        if (!initialized) {
          await markCollectionInitialized("cscBookings");
        }
        globalForCsc.__makkalCscBookingsDbCache = { docs: [], expiresAt: Date.now() + CSC_CACHE_TTL_MS };
        return [];
      } catch (err) {
        handleFirestoreError("CscRepository.loadBookingsFromDb", err);
        return null;
      } finally {
        globalForCsc.__makkalCscBookingsInflight = null;
      }
    })();
    return globalForCsc.__makkalCscBookingsInflight;
  }

  static async listPublicCenters(filters?: {
    district?: string;
    search?: string;
    mode?: BookingMode;
  }): Promise<PublicCscCenter[]> {
    let centers = await this.loadCentersFromDb();
    if (centers === null) {
      assertFirestoreForProduction("CscRepository.listPublicCenters");
      centers = getMemCenters();
    }

    return centers
      .filter((c) => c.approvalStatus === "approved")
      .filter((c) => {
        if (filters?.district && filters.district !== "all") {
          if (c.district.toLowerCase() !== filters.district.toLowerCase()) return false;
        }
        if (filters?.mode === "online" && !c.supportsOnline) return false;
        if (filters?.mode === "offline" && !c.supportsOffline) return false;
        if (filters?.search) {
          const q = filters.search.toLowerCase();
          const match =
            c.centerName.toLowerCase().includes(q) ||
            c.district.toLowerCase().includes(q) ||
            c.address.toLowerCase().includes(q) ||
            c.pincode.includes(q) ||
            c.cscCode.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .map(sanitizePublicCenter);
  }

  static async listAllCentersForAdmin(): Promise<Array<Omit<CscCenter, "passwordHash">>> {
    let centers = await this.loadCentersFromDb();
    if (centers === null) {
      assertFirestoreForProduction("CscRepository.listAllCentersForAdmin");
      centers = getMemCenters();
    }
    return [...centers]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map(sanitizeSafeCenter);
  }

  static async getCenterById(id: string): Promise<CscCenter | null> {
    const db = getActiveAdminDb();
    if (db) {
      try {
        const doc = await withDevFirestoreTimeout(
          db.collection("cscCenters").doc(id).get(),
          "CscRepository.getCenterById"
        );
        if (doc.exists) return doc.data() as CscCenter;
      } catch (err) {
        handleFirestoreError("CscRepository.getCenterById", err);
      }
    }
    assertFirestoreForProduction("CscRepository.getCenterById");
    return getMemCenters().find((c) => c.id === id) || null;
  }

  static async getCenterByEmail(email: string): Promise<CscCenter | null> {
    const normalized = email.toLowerCase().trim();
    let centers = await this.loadCentersFromDb();
    if (centers === null) {
      assertFirestoreForProduction("CscRepository.getCenterByEmail");
      centers = getMemCenters();
    }
    return centers.find((c) => c.email.toLowerCase().trim() === normalized) || null;
  }

  static async registerCenter(input: {
    centerName: string;
    centerName_ta?: string;
    cscCode: string;
    ownerName: string;
    email: string;
    phone: string;
    district: string;
    address: string;
    pincode: string;
    landmark?: string;
    photoUrl?: string;
    mapUrl?: string;
    countersCount: number;
    slotDurationMinutes?: number;
    openTime?: string;
    closeTime?: string;
    servicesOffered?: string[];
    supportsOnline: boolean;
    supportsOffline: boolean;
    password: string;
  }): Promise<Omit<CscCenter, "passwordHash">> {
    const existing = await this.getCenterByEmail(input.email);
    if (existing) {
      throw new Error("EMAIL_ALREADY_EXISTS");
    }

    let centers = await this.loadCentersFromDb();
    if (centers === null) {
      assertFirestoreForProduction("CscRepository.registerCenter");
      centers = getMemCenters();
    }
    if (centers.some((c) => c.cscCode.toLowerCase() === input.cscCode.trim().toLowerCase())) {
      throw new Error("CSC_CODE_ALREADY_EXISTS");
    }

    const now = new Date().toISOString();
    const id = `csc-${crypto.randomUUID().slice(0, 8)}`;
    const newCenter: CscCenter = {
      id,
      cscCode: input.cscCode.trim().toUpperCase(),
      centerName: input.centerName.trim(),
      centerName_ta: input.centerName_ta?.trim() || input.centerName.trim(),
      ownerName: input.ownerName.trim(),
      email: input.email.toLowerCase().trim(),
      phone: input.phone.trim(),
      district: input.district.trim(),
      address: input.address.trim(),
      pincode: input.pincode.trim(),
      landmark: input.landmark?.trim(),
      photoUrl: input.photoUrl?.trim() || "/assets/icon-192x192.png",
      mapUrl: input.mapUrl?.trim(),
      countersCount: input.countersCount,
      slotDurationMinutes: input.slotDurationMinutes || 30,
      supportsOnline: input.supportsOnline,
      supportsOffline: input.supportsOffline,
      openTime: input.openTime?.trim() || "09:30 AM",
      closeTime: input.closeTime?.trim() || "06:30 PM",
      servicesOffered:
        input.servicesOffered && input.servicesOffered.length > 0
          ? input.servicesOffered
          : ["all"],
      approvalStatus: "pending_approval",
      rating: 0,
      reviewCount: 0,
      passwordHash: hashPassword(input.password),
      createdAt: now,
      updatedAt: now,
    };

    let wroteToDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("cscCenters").doc(id).set(stripUndefined(newCenter)),
          "CscRepository.registerCenter"
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.registerCenter", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.registerCenter");
      getMemCenters().unshift(newCenter);
    }

    await AuditRepository.log({
      adminId: id,
      adminEmail: newCenter.email,
      actionType: "CREATE",
      collectionName: "cscCenters",
      documentId: id,
      details: `CSC Registration: ${newCenter.centerName} (${newCenter.cscCode}, ${newCenter.district}) awaiting admin approval.`,
      actionResult: "SUCCESS",
    });

    this.invalidateCentersCache();
    return sanitizeSafeCenter(newCenter);
  }

  static async verifyCenterCredentials(
    email: string,
    password: string
  ): Promise<{ center?: Omit<CscCenter, "passwordHash">; errorCode?: string; reason?: string }> {
    const center = await this.getCenterByEmail(email);
    if (!center || !center.passwordHash) {
      return { errorCode: "INVALID_CREDENTIALS" };
    }
    const ok = verifyPassword(password, center.passwordHash);
    if (!ok) {
      return { errorCode: "INVALID_CREDENTIALS" };
    }
    if (center.approvalStatus === "pending_approval") {
      return {
        errorCode: "PENDING_ADMIN_APPROVAL",
        reason: "Your CSC Center registration is pending Admin approval.",
        center: sanitizeSafeCenter(center),
      };
    }
    if (center.approvalStatus === "rejected") {
      return {
        errorCode: "CSC_REJECTED",
        reason: center.rejectionReason || "Your CSC registration was rejected by Admin.",
        center: sanitizeSafeCenter(center),
      };
    }
    if (center.approvalStatus === "suspended") {
      return {
        errorCode: "CSC_SUSPENDED",
        reason: center.rejectionReason || "Your CSC center account is currently suspended.",
        center: sanitizeSafeCenter(center),
      };
    }
    return { center: sanitizeSafeCenter(center) };
  }

  static async updateCenterApproval(
    centerId: string,
    status: CscApprovalStatus,
    adminActor: string,
    reason?: string
  ): Promise<Omit<CscCenter, "passwordHash"> | null> {
    const existing = await this.getCenterById(centerId);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updated: CscCenter = {
      ...existing,
      approvalStatus: status,
      rejectionReason: status === "approved" ? undefined : reason?.trim() || existing.rejectionReason,
      approvedBy: status === "approved" ? adminActor : existing.approvedBy,
      approvedAt: status === "approved" ? now : existing.approvedAt,
      updatedAt: now,
    };

    let wroteToDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("cscCenters").doc(centerId).set(stripUndefined(updated), { merge: true }),
          "CscRepository.updateCenterApproval"
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.updateCenterApproval", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.updateCenterApproval");
      const list = getMemCenters();
      const idx = list.findIndex((c) => c.id === centerId);
      if (idx >= 0) list[idx] = updated;
    }

    await AuditRepository.log({
      adminId: adminActor,
      adminEmail: adminActor,
      actionType: status === "approved" ? "VERIFY" : "UPDATE",
      collectionName: "cscCenters",
      documentId: centerId,
      details: reason || `CSC Center ${existing.centerName} status set to ${status}`,
      actionResult: "SUCCESS",
    });

    this.invalidateCentersCache();
    return sanitizeSafeCenter(updated);
  }

  static async deleteCenter(
    centerId: string,
    adminActor: string,
    reason?: string
  ): Promise<{ deletedCenter: Omit<CscCenter, "passwordHash">; deletedBookingsCount: number } | null> {
    const existing = await this.getCenterById(centerId);
    if (!existing) return null;

    let deletedBookingsCount = 0;
    const db = getActiveAdminDb();
    let wroteToDb = false;

    if (db) {
      try {
        const [bookingsSnap, holdsSnap] = await Promise.all([
          withDevFirestoreTimeout(
            db.collection("cscBookings").where("centerId", "==", centerId).get(),
            "CscRepository.deleteCenter.bookings"
          ),
          withDevFirestoreTimeout(
            db.collection("cscSlotHolds").where("centerId", "==", centerId).get(),
            "CscRepository.deleteCenter.holds"
          ),
        ]);

        deletedBookingsCount = bookingsSnap.size;
        const refs = [
          db.collection("cscCenters").doc(centerId),
          ...bookingsSnap.docs.map((d) => d.ref),
          ...holdsSnap.docs.map((d) => d.ref),
        ];

        for (let i = 0; i < refs.length; i += 400) {
          const batch = db.batch();
          for (const ref of refs.slice(i, i + 400)) {
            batch.delete(ref);
          }
          await withDevFirestoreTimeout(batch.commit(), "CscRepository.deleteCenter.batch");
        }

        await markCollectionInitialized("cscCenters");
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.deleteCenter", err);
      }
    }

    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.deleteCenter");
    }

    // Also remove from in-memory fallback / local state
    const memCenters = getMemCenters();
    const cIdx = memCenters.findIndex((c) => c.id === centerId);
    if (cIdx >= 0) memCenters.splice(cIdx, 1);

    const memBookings = getMemBookings();
    let memDeletedCount = 0;
    for (let i = memBookings.length - 1; i >= 0; i--) {
      if (memBookings[i].centerId === centerId) {
        memBookings.splice(i, 1);
        memDeletedCount += 1;
      }
    }
    if (!wroteToDb) {
      deletedBookingsCount = memDeletedCount;
    }

    const memHolds = getMemHolds();
    for (const [k, v] of memHolds.entries()) {
      if (v.centerId === centerId) {
        memHolds.delete(k);
      }
    }

    await AuditRepository.log({
      adminId: adminActor,
      adminEmail: adminActor,
      actionType: "DELETE",
      collectionName: "cscCenters",
      documentId: centerId,
      previousVersion: sanitizeSafeCenter(existing),
      details:
        reason?.trim() ||
        `Deleted CSC Center "${existing.centerName}" (${existing.cscCode}, ${existing.district}) and ${deletedBookingsCount} linked bookings.`,
      actionResult: "SUCCESS",
    });

    this.invalidateCentersCache();
    this.invalidateBookingsCache();

    return {
      deletedCenter: sanitizeSafeCenter(existing),
      deletedBookingsCount,
    };
  }

  static async deleteBooking(
    bookingId: string,
    adminActor: string,
    reason?: string
  ): Promise<CscBooking | null> {
    const db = getActiveAdminDb();
    let existing: CscBooking | null = null;
    if (db) {
      try {
        const doc = await withDevFirestoreTimeout(
          db.collection("cscBookings").doc(bookingId).get(),
          "CscRepository.deleteBooking.read"
        );
        if (doc.exists) existing = doc.data() as CscBooking;
      } catch (err) {
        handleFirestoreError("CscRepository.deleteBooking.read", err);
      }
    }
    if (!existing) {
      existing = getMemBookings().find((b) => b.id === bookingId) || null;
    }
    if (!existing) return null;

    let wroteToDb = false;
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("cscBookings").doc(bookingId).delete(),
          "CscRepository.deleteBooking.delete"
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.deleteBooking.delete", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.deleteBooking");
    }

    const memBookings = getMemBookings();
    const idx = memBookings.findIndex((b) => b.id === bookingId);
    if (idx >= 0) memBookings.splice(idx, 1);

    await AuditRepository.log({
      adminId: adminActor,
      adminEmail: adminActor,
      actionType: "DELETE",
      collectionName: "cscBookings",
      documentId: bookingId,
      previousVersion: existing,
      details:
        reason?.trim() ||
        `Deleted booking ${existing.ticketCode} (${existing.bookingDate} ${existing.timeSlot}) by Admin.`,
      actionResult: "SUCCESS",
    });

    this.invalidateBookingsCache();
    return existing;
  }

  static async updateCenterProfile(
    centerId: string,
    updates: Partial<
      Pick<
        CscCenter,
        | "centerName"
        | "centerName_ta"
        | "ownerName"
        | "phone"
        | "district"
        | "address"
        | "pincode"
        | "landmark"
        | "photoUrl"
        | "mapUrl"
        | "openTime"
        | "closeTime"
        | "countersCount"
        | "slotDurationMinutes"
        | "blockedDates"
        | "customTimeSlots"
        | "supportsOnline"
        | "supportsOffline"
      >
    >
  ): Promise<Omit<CscCenter, "passwordHash"> | null> {
    const existing = await this.getCenterById(centerId);
    if (!existing) return null;

    const updated: CscCenter = {
      ...existing,
      ...stripUndefined(updates as Record<string, any>),
      updatedAt: new Date().toISOString(),
    };

    let wroteToDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.collection("cscCenters").doc(centerId).set(stripUndefined(updated), { merge: true }),
          "CscRepository.updateCenterProfile"
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.updateCenterProfile", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.updateCenterProfile");
      const list = getMemCenters();
      const idx = list.findIndex((c) => c.id === centerId);
      if (idx >= 0) list[idx] = updated;
    }

    this.invalidateCentersCache();
    return sanitizeSafeCenter(updated);
  }

  static async listAllBookings(): Promise<CscBooking[]> {
    let bookings = await this.loadBookingsFromDb();
    if (bookings === null) {
      assertFirestoreForProduction("CscRepository.listAllBookings");
      bookings = getMemBookings();
    }
    return [...bookings].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  static async listBookingsForCenter(centerId: string): Promise<CscBooking[]> {
    const all = await this.listAllBookings();
    return all.filter((b) => b.centerId === centerId);
  }

  static async getBookedSeatKeys(
    centerId: string,
    bookingDate: string,
    mode?: BookingMode
  ): Promise<string[]> {
    const bookings = await this.listBookingsForCenter(centerId);
    const keys = new Set<string>();
    for (const b of bookings) {
      if (b.bookingDate !== bookingDate || !ACTIVE_SEAT_STATUSES.has(b.status)) continue;
      const normalizedMode = mode || b.mode;
      // Unified counter lock: C1 and V1 refer to Desk 1 across both channels
      const deskDigits = b.seatLabel.replace(/\D/g, "");
      if (b.mode === normalizedMode || !mode) {
        keys.add(`${b.timeSlot}|${b.seatLabel}|${b.mode}`);
      }
      if (deskDigits) {
        if (!mode || mode === "online") {
          keys.add(`${b.timeSlot}|V${deskDigits}|online`);
        }
        if (!mode || mode === "offline") {
          keys.add(`${b.timeSlot}|C${deskDigits}|offline`);
        }
      }
    }
    return Array.from(keys);
  }

  private static async listActiveHoldsForCenter(
    centerId: string,
    mode?: BookingMode
  ): Promise<SlotHold[]> {
    const now = Date.now();
    const db = getActiveAdminDb();
    if (db) {
      try {
        const snap = await withDevFirestoreTimeout(
          db.collection("cscSlotHolds").where("centerId", "==", centerId).get(),
          "CscRepository.listActiveHoldsForCenter"
        );
        return snap.docs
          .map((d) => d.data() as SlotHold)
          .filter((h) => h.expiresAt > now && (!mode || h.mode === mode));
      } catch (err) {
        handleFirestoreError("CscRepository.listActiveHoldsForCenter", err);
      }
    }
    assertFirestoreForProduction("CscRepository.listActiveHoldsForCenter");
    const results: SlotHold[] = [];
    for (const hold of getMemHolds().values()) {
      if (hold.centerId === centerId && hold.expiresAt > now && (!mode || hold.mode === mode)) {
        results.push(hold);
      }
    }
    return results;
  }

  private static async listActiveHoldsForCenterDate(
    centerId: string,
    bookingDate: string,
    mode?: BookingMode
  ): Promise<SlotHold[]> {
    const now = Date.now();
    const db = getActiveAdminDb();
    if (db) {
      try {
        const snap = await withDevFirestoreTimeout(
          db
            .collection("cscSlotHolds")
            .where("centerId", "==", centerId)
            .where("bookingDate", "==", bookingDate)
            .get(),
          "CscRepository.listActiveHolds"
        );
        return snap.docs
          .map((d) => d.data() as SlotHold)
          .filter((h) => h.expiresAt > now && (!mode || h.mode === mode));
      } catch (err) {
        handleFirestoreError("CscRepository.listActiveHolds", err);
      }
    }
    assertFirestoreForProduction("CscRepository.listActiveHolds");
    const results: SlotHold[] = [];
    for (const hold of getMemHolds().values()) {
      if (
        hold.centerId === centerId &&
        hold.bookingDate === bookingDate &&
        hold.expiresAt > now &&
        (!mode || hold.mode === mode)
      ) {
        results.push(hold);
      }
    }
    return results;
  }

  static async getSeatAvailability(
    centerId: string,
    bookingDate: string,
    mode?: BookingMode,
    viewerHoldToken?: string
  ): Promise<{
    bookedKeys: string[];
    heldByOthersKeys: string[];
    myHold: SlotHold | null;
  }> {
    const [bookedKeys, activeHolds] = await Promise.all([
      this.getBookedSeatKeys(centerId, bookingDate, mode),
      this.listActiveHoldsForCenterDate(centerId, bookingDate, mode),
    ]);

    const heldByOthersKeys: string[] = [];
    let myHold: SlotHold | null = null;
    for (const hold of activeHolds) {
      const seatKey = `${hold.timeSlot}|${hold.seatLabel}|${hold.mode}`;
      if (viewerHoldToken && hold.holdToken === viewerHoldToken) {
        if (!myHold || hold.expiresAt > myHold.expiresAt) {
          myHold = hold;
        }
      } else {
        heldByOthersKeys.push(seatKey);
      }
    }

    return { bookedKeys, heldByOthersKeys, myHold };
  }

  static async acquireSlotHold(input: {
    centerId: string;
    bookingDate: string;
    timeSlot: string;
    seatLabel: string;
    mode: BookingMode;
    holdToken: string;
  }): Promise<{ hold: SlotHold; remainingSeconds: number }> {
    const center = await this.getCenterById(input.centerId);
    if (!center || center.approvalStatus !== "approved") {
      throw new Error("CSC_CENTER_NOT_AVAILABLE");
    }
    if (center.blockedDates?.includes(input.bookingDate)) {
      throw new Error("CENTER_HOLIDAY_BLOCKED");
    }
    if (input.mode === "online" && !center.supportsOnline) {
      throw new Error("ONLINE_MODE_UNSUPPORTED");
    }
    if (input.mode === "offline" && !center.supportsOffline) {
      throw new Error("OFFLINE_MODE_UNSUPPORTED");
    }
    if (isTimeSlotPassedIST(input.bookingDate, input.timeSlot)) {
      throw new Error("SLOT_TIME_PASSED");
    }

    const seatUpper = input.seatLabel.toUpperCase();
    const bookedKeys = await this.getBookedSeatKeys(center.id, input.bookingDate, input.mode);
    const shortKey = `${input.timeSlot}|${seatUpper}|${input.mode}`;
    if (bookedKeys.includes(shortKey)) {
      throw new Error("SLOT_ALREADY_BOOKED");
    }

    const now = Date.now();
    const expiresAt = now + SLOT_HOLD_DURATION_MS;
    const fullKey = makeSlotKey(center.id, input.bookingDate, input.timeSlot, seatUpper, input.mode);
    const holdDocId = Buffer.from(fullKey).toString("base64url").slice(0, 96);

    const hold: SlotHold = {
      holdId: holdDocId,
      holdToken: input.holdToken,
      centerId: center.id,
      bookingDate: input.bookingDate,
      timeSlot: input.timeSlot,
      seatLabel: seatUpper,
      mode: input.mode,
      createdAt: now,
      expiresAt,
    };

    let wroteToDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        await withDevFirestoreTimeout(
          db.runTransaction(async (tx) => {
            const docRef = db.collection("cscSlotHolds").doc(holdDocId);
            const snap = await tx.get(docRef);
            if (snap.exists) {
              const existing = snap.data() as SlotHold;
              if (existing.expiresAt > now && existing.holdToken !== input.holdToken) {
                const rem = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
                throw new Error(`SLOT_ON_HOLD:${rem}`);
              }
            }
            // Clear any prior holds held by this same browser token
            const mineSnap = await tx.get(
              db.collection("cscSlotHolds").where("holdToken", "==", input.holdToken)
            );
            for (const oldDoc of mineSnap.docs) {
              if (oldDoc.id !== holdDocId) {
                tx.delete(oldDoc.ref);
              }
            }
            tx.set(docRef, { ...hold, ttlAt: new Date(expiresAt) });
          }),
          "CscRepository.acquireSlotHold"
        );
        wroteToDb = true;
      } catch (err) {
        if (err instanceof Error && err.message.startsWith("SLOT_ON_HOLD")) {
          throw err;
        }
        handleFirestoreError("CscRepository.acquireSlotHold", err);
      }
    }

    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.acquireSlotHold");
      const mem = getMemHolds();
      const existing = mem.get(fullKey);
      if (existing && existing.expiresAt > now && existing.holdToken !== input.holdToken) {
        const rem = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
        throw new Error(`SLOT_ON_HOLD:${rem}`);
      }
      for (const [k, v] of mem.entries()) {
        if (v.holdToken === input.holdToken) {
          mem.delete(k);
        }
      }
      mem.set(fullKey, hold);
    }

    return {
      hold,
      remainingSeconds: Math.round(SLOT_HOLD_DURATION_MS / 1000),
    };
  }

  static async releaseSlotHold(holdToken: string): Promise<void> {
    if (!holdToken) return;
    let deletedFromDb = false;
    const db = getActiveAdminDb();
    if (db) {
      try {
        const snap = await withDevFirestoreTimeout(
          db.collection("cscSlotHolds").where("holdToken", "==", holdToken).get(),
          "CscRepository.releaseSlotHold"
        );
        if (!snap.empty) {
          const batch = db.batch();
          for (const d of snap.docs) {
            batch.delete(d.ref);
          }
          await withDevFirestoreTimeout(batch.commit(), "CscRepository.releaseSlotHold.commit");
        }
        deletedFromDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.releaseSlotHold", err);
      }
    }
    if (!deletedFromDb) {
      assertFirestoreForProduction("CscRepository.releaseSlotHold");
      const mem = getMemHolds();
      for (const [k, v] of mem.entries()) {
        if (v.holdToken === holdToken) {
          mem.delete(k);
        }
      }
    }
  }

  static async findBookingForTracking(query: {
    ticketCode?: string;
    phone?: string;
  }): Promise<CscBooking[]> {
    const all = await this.listAllBookings();
    const ticket = query.ticketCode?.trim().toUpperCase();
    const phoneDigits = query.phone?.replace(/\D/g, "");

    if (ticket) {
      return all.filter((b) => b.ticketCode.toUpperCase() === ticket);
    }
    if (phoneDigits && phoneDigits.length >= 10) {
      return all.filter((b) => b.customerPhone.replace(/\D/g, "").endsWith(phoneDigits.slice(-10)));
    }
    return [];
  }

  static async createBooking(input: {
    centerId: string;
    serviceSlug: string;
    serviceTitle_en: string;
    serviceTitle_ta: string;
    customerName: string;
    customerPhone: string;
    customerNotes?: string;
    docsReadyChecked?: boolean;
    consentAccepted?: boolean;
    bookingDate: string;
    timeSlot: string;
    seatLabel: string;
    mode: BookingMode;
    bookingSource: BookingSource;
    autoApprove?: boolean;
    holdToken?: string;
  }): Promise<CscBooking> {
    const center = await this.getCenterById(input.centerId);
    if (!center || center.approvalStatus !== "approved") {
      throw new Error("CSC_CENTER_NOT_AVAILABLE");
    }
    if (center.blockedDates?.includes(input.bookingDate)) {
      throw new Error("CENTER_HOLIDAY_BLOCKED");
    }
    if (input.mode === "online" && !center.supportsOnline) {
      throw new Error("ONLINE_MODE_UNSUPPORTED");
    }
    if (input.mode === "offline" && !center.supportsOffline) {
      throw new Error("OFFLINE_MODE_UNSUPPORTED");
    }
    if (isTimeSlotPassedIST(input.bookingDate, input.timeSlot)) {
      throw new Error("SLOT_TIME_PASSED");
    }

    if (input.bookingSource === "online_customer" && isTimeSlotPassedIST(input.bookingDate, input.timeSlot)) {
      throw new Error("SLOT_TIME_PASSED");
    }

    const phoneDigits = input.customerPhone.replace(/\D/g, "").slice(-10);
    const existingForCenter = await this.listBookingsForCenter(center.id);
    const duplicateSameDay = existingForCenter.some(
      (b) =>
        b.bookingDate === input.bookingDate &&
        b.serviceSlug === input.serviceSlug &&
        ACTIVE_SEAT_STATUSES.has(b.status) &&
        b.customerPhone.replace(/\D/g, "").slice(-10) === phoneDigits
    );
    if (duplicateSameDay) {
      throw new Error("DUPLICATE_BOOKING");
    }

    const unifiedKeys = await this.getBookedSeatKeys(center.id, input.bookingDate, input.mode);
    const seatUpperCheck = input.seatLabel.toUpperCase();
    if (unifiedKeys.includes(`${input.timeSlot}|${seatUpperCheck}|${input.mode}`)) {
      throw new Error("SLOT_ALREADY_BOOKED");
    }

    const now = new Date().toISOString();
    const id = `bkg-${crypto.randomUUID().slice(0, 10)}`;
    const ticketCode = generateTicketCode();
    const qrToken = crypto.randomBytes(8).toString("hex");
    const initialStatus: BookingStatus = input.autoApprove ? "approved" : "pending_approval";

    const record: CscBooking = {
      id,
      ticketCode,
      qrToken,
      centerId: center.id,
      centerName: center.centerName,
      district: center.district,
      serviceSlug: input.serviceSlug,
      serviceTitle_en: input.serviceTitle_en,
      serviceTitle_ta: input.serviceTitle_ta,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerNotes: input.customerNotes?.trim() || undefined,
      docsReadyChecked: input.docsReadyChecked,
      consentAccepted: input.consentAccepted,
      bookingDate: input.bookingDate,
      timeSlot: input.timeSlot,
      seatLabel: input.seatLabel.toUpperCase(),
      mode: input.mode,
      bookingSource: input.bookingSource,
      status: initialStatus,
      approvedAt: input.autoApprove ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };

    let wroteToDb = false;
    const nowMs = Date.now();
    const fullHoldKey = makeSlotKey(
      center.id,
      input.bookingDate,
      input.timeSlot,
      record.seatLabel,
      input.mode
    );
    const holdDocId = Buffer.from(fullHoldKey).toString("base64url").slice(0, 96);

    const db = getActiveAdminDb();
    if (db) {
      const slotLockId = `${center.id}_${input.bookingDate}_${input.timeSlot}_${record.seatLabel}_${input.mode}`.replace(
        /[^a-zA-Z0-9_-]/g,
        "_"
      );
      try {
        await withDevFirestoreTimeout(
          db.runTransaction(async (tx) => {
            const slotQuery = db
              .collection("cscBookings")
              .where("centerId", "==", center.id)
              .where("bookingDate", "==", input.bookingDate)
              .where("timeSlot", "==", input.timeSlot);

            const holdRef = db.collection("cscSlotHolds").doc(holdDocId);
            const [existingSnap, holdSnap] = await Promise.all([tx.get(slotQuery), tx.get(holdRef)]);

            const targetDeskDigits = record.seatLabel.replace(/\D/g, "");
            const conflict = existingSnap.docs.some((d) => {
              const b = d.data() as CscBooking;
              if (!ACTIVE_SEAT_STATUSES.has(b.status)) return false;
              const existingDigits = b.seatLabel.replace(/\D/g, "");
              return (
                b.seatLabel === record.seatLabel ||
                (Boolean(targetDeskDigits) && existingDigits === targetDeskDigits)
              );
            });
            if (conflict) {
              throw new Error("SLOT_ALREADY_BOOKED");
            }
            if (holdSnap.exists) {
              const existingHold = holdSnap.data() as SlotHold;
              if (existingHold.expiresAt > nowMs && existingHold.holdToken !== input.holdToken) {
                const rem = Math.max(1, Math.ceil((existingHold.expiresAt - nowMs) / 1000));
                throw new Error(`SLOT_ON_HOLD:${rem}`);
              }
              tx.delete(holdRef);
            }
            tx.set(db.collection("cscBookings").doc(id), stripUndefined({ ...record, slotLockId }));
          }),
          "CscRepository.createBooking"
        );
        wroteToDb = true;
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === "SLOT_ALREADY_BOOKED" || err.message.startsWith("SLOT_ON_HOLD"))
        ) {
          throw err;
        }
        handleFirestoreError("CscRepository.createBooking", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.createBooking");
      const list = getMemBookings();
      const conflict = list.some(
        (b) =>
          b.centerId === center.id &&
          b.bookingDate === input.bookingDate &&
          b.timeSlot === input.timeSlot &&
          b.seatLabel === record.seatLabel &&
          b.mode === input.mode &&
          ACTIVE_SEAT_STATUSES.has(b.status)
      );
      if (conflict) {
        throw new Error("SLOT_ALREADY_BOOKED");
      }
      const memHolds = getMemHolds();
      const activeHold = memHolds.get(fullHoldKey);
      if (activeHold && activeHold.expiresAt > nowMs && activeHold.holdToken !== input.holdToken) {
        const rem = Math.max(1, Math.ceil((activeHold.expiresAt - nowMs) / 1000));
        throw new Error(`SLOT_ON_HOLD:${rem}`);
      }
      memHolds.delete(fullHoldKey);
      if (input.holdToken) {
        for (const [k, v] of memHolds.entries()) {
          if (v.holdToken === input.holdToken) memHolds.delete(k);
        }
      }
      list.unshift(record);
    }

    this.invalidateBookingsCache();
    return record;
  }

  static async updateBookingStatus(
    bookingId: string,
    centerId: string,
    action: "approve" | "reject" | "check_in" | "start_service" | "complete" | "no_show" | "cancel",
    reason?: string
  ): Promise<CscBooking | null> {
    let existing: CscBooking | undefined;
    const dbRead = getActiveAdminDb();
    if (dbRead) {
      try {
        const doc = await withDevFirestoreTimeout(
          dbRead.collection("cscBookings").doc(bookingId).get(),
          "CscRepository.updateBookingStatus.read"
        );
        if (doc.exists) existing = doc.data() as CscBooking;
      } catch (err) {
        handleFirestoreError("CscRepository.updateBookingStatus.read", err);
      }
    }
    if (!existing) {
      assertFirestoreForProduction("CscRepository.updateBookingStatus.read");
      existing = getMemBookings().find((b) => b.id === bookingId);
    }

    if (!existing || existing.centerId !== centerId) {
      return null;
    }

    const now = new Date().toISOString();
    const updated: CscBooking = { ...existing, updatedAt: now };

    switch (action) {
      case "approve":
        updated.status = "approved";
        updated.approvedAt = now;
        updated.rejectionReason = undefined;
        break;
      case "reject":
        updated.status = "rejected";
        updated.rejectionReason = reason?.trim() || "Slot unavailable at selected counter.";
        break;
      case "check_in":
        updated.status = "checked_in";
        updated.checkedInAt = existing.checkedInAt || now;
        if (!updated.approvedAt) updated.approvedAt = now;
        break;
      case "start_service":
        updated.status = "in_progress";
        updated.checkedInAt = existing.checkedInAt || now;
        updated.serviceStartedAt = now;
        break;
      case "complete":
        updated.status = "completed";
        updated.checkedInAt = existing.checkedInAt || now;
        updated.serviceStartedAt = existing.serviceStartedAt || now;
        updated.completedAt = now;
        break;
      case "no_show":
        updated.status = "no_show";
        break;
      case "cancel":
        updated.status = "cancelled";
        break;
    }

    let wroteToDb = false;
    const dbWrite = getActiveAdminDb();
    if (dbWrite) {
      try {
        await withDevFirestoreTimeout(
          dbWrite.collection("cscBookings").doc(bookingId).set(stripUndefined(updated), { merge: true }),
          "CscRepository.updateBookingStatus.write"
        );
        wroteToDb = true;
      } catch (err) {
        handleFirestoreError("CscRepository.updateBookingStatus.write", err);
      }
    }
    if (!wroteToDb) {
      assertFirestoreForProduction("CscRepository.updateBookingStatus.write");
      const list = getMemBookings();
      const idx = list.findIndex((b) => b.id === bookingId);
      if (idx >= 0) list[idx] = updated;
    }

    this.invalidateBookingsCache();
    return updated;
  }

  static async getQueueAnalytics(): Promise<CscQueueAnalytics> {
    const [centers, bookings] = await Promise.all([
      this.listAllCentersForAdmin(),
      this.listAllBookings(),
    ]);

    const nowMs = Date.now();
    const liveQueueRaw = bookings
      .filter((b) => b.status === "checked_in" || b.status === "in_progress")
      .map((b) => {
        const startTs = b.checkedInAt ? new Date(b.checkedInAt).getTime() : new Date(b.updatedAt).getTime();
        const waitMinutes = Math.max(0, Math.round((nowMs - startTs) / 60_000));
        return {
          bookingId: b.id,
          ticketCode: b.ticketCode,
          customerName: b.customerName,
          serviceTitle_en: b.serviceTitle_en,
          centerId: b.centerId,
          centerName: b.centerName,
          district: b.district,
          mode: b.mode,
          bookingSource: b.bookingSource,
          status: b.status,
          checkedInAt: b.checkedInAt || b.updatedAt,
          waitMinutes,
          timeSlot: b.timeSlot,
          seatLabel: b.seatLabel,
        };
      })
      .sort((a, b) => b.waitMinutes - a.waitMinutes);

    const waitingCustomersCount = liveQueueRaw.filter((q) => q.status === "checked_in").length;
    const inProgressCustomersCount = liveQueueRaw.filter((q) => q.status === "in_progress").length;
    const totalWait = liveQueueRaw.reduce((sum, q) => sum + q.waitMinutes, 0);
    const avgWaitMinutes = liveQueueRaw.length > 0 ? Math.round(totalWait / liveQueueRaw.length) : 0;
    const maxCurrentWaitMinutes = liveQueueRaw.length > 0 ? liveQueueRaw[0]!.waitMinutes : 0;

    return {
      totalCenters: centers.length,
      pendingCenters: centers.filter((c) => c.approvalStatus === "pending_approval").length,
      approvedCenters: centers.filter((c) => c.approvalStatus === "approved").length,
      rejectedCenters: centers.filter(
        (c) => c.approvalStatus === "rejected" || c.approvalStatus === "suspended"
      ).length,
      waitingCustomersCount,
      inProgressCustomersCount,
      pendingBookingsCount: bookings.filter((b) => b.status === "pending_approval").length,
      completedTodayCount: bookings.filter((b) => b.status === "completed").length,
      onlineBookingsCount: bookings.filter((b) => b.mode === "online").length,
      offlineBookingsCount: bookings.filter((b) => b.mode === "offline").length,
      avgWaitMinutes,
      maxCurrentWaitMinutes,
      liveQueue: liveQueueRaw,
    };
  }

  static async getCenterCalendarAvailability(
    centerId: string,
    daysCount = 21
  ): Promise<DateAvailabilitySummary[]> {
    const center = await this.getCenterById(centerId);
    if (!center || center.approvalStatus !== "approved") return [];

    const [bookings, allCenterHolds] = await Promise.all([
      this.listBookingsForCenter(centerId),
      this.listActiveHoldsForCenter(centerId, "online"),
    ]);
    return this.computeCalendarAvailabilityFromData(center, bookings, allCenterHolds, daysCount);
  }

  private static computeCalendarAvailabilityFromData(
    center: Pick<CscCenter, "id" | "approvalStatus" | "blockedDates" | "countersCount" | "openTime" | "closeTime" | "slotDurationMinutes" | "customTimeSlots">,
    bookings: CscBooking[],
    allCenterHolds: SlotHold[],
    daysCount: number
  ): DateAvailabilitySummary[] {
    if (center.approvalStatus !== "approved") return [];
    const blockedSet = new Set(center.blockedDates || []);
    const slots = getEffectiveCenterSlotGroups(center as CscCenter).flatMap((g) => g.slots);
    const desksCount = Math.min(Math.max(center.countersCount || 3, 1), 6);
    const deskLabels = Array.from({ length: desksCount }, (_, i) => `V${i + 1}`);

    const holdsByDate = new Map<string, SlotHold[]>();
    for (const h of allCenterHolds) {
      const arr = holdsByDate.get(h.bookingDate) || [];
      arr.push(h);
      holdsByDate.set(h.bookingDate, arr);
    }

    const { dateStr: todayStr, minutesOfDay: nowMinutes } = getNowIST();
    const baseMs = new Date(`${todayStr}T00:00:00+05:30`).getTime();

    const summaries: DateAvailabilitySummary[] = [];
    for (let i = 0; i < daysCount; i++) {
      const istShifted = new Date(baseMs + i * 86_400_000 + 5.5 * 3600_000);
      const dateStr = `${istShifted.getUTCFullYear()}-${String(istShifted.getUTCMonth() + 1).padStart(2, "0")}-${String(istShifted.getUTCDate()).padStart(2, "0")}`;

      if (blockedSet.has(dateStr)) {
        summaries.push({
          date: dateStr,
          totalDesks: 0,
          availableDesks: 0,
          bookedOrHeldDesks: 0,
          status: "holiday",
          nextAvailableSlot: null,
        });
        continue;
      }

      const dayBookings = bookings.filter(
        (b) => b.bookingDate === dateStr && ACTIVE_SEAT_STATUSES.has(b.status)
      );
      const occupiedDeskKeys = new Set<string>();
      for (const b of dayBookings) {
        const digits = b.seatLabel.replace(/\D/g, "");
        if (digits) occupiedDeskKeys.add(`${b.timeSlot}|V${digits}`);
      }

      const activeHolds = holdsByDate.get(dateStr) || [];
      for (const h of activeHolds) {
        const digits = h.seatLabel.replace(/\D/g, "");
        if (digits) occupiedDeskKeys.add(`${h.timeSlot}|V${digits}`);
      }

      let totalDesks = 0;
      let availableDesks = 0;
      let nextAvailableSlot: string | null = null;

      for (const slot of slots) {
        if (dateStr === todayStr) {
          const slotMins = parseTimeSlotMinutes(slot);
          if (slotMins >= 0 && slotMins <= nowMinutes + 15) continue;
        }
        for (const desk of deskLabels) {
          totalDesks += 1;
          if (!occupiedDeskKeys.has(`${slot}|${desk}`)) {
            availableDesks += 1;
            if (!nextAvailableSlot) nextAvailableSlot = slot;
          }
        }
      }

      const status: DateAvailabilitySummary["status"] =
        totalDesks === 0 || availableDesks === 0
          ? "full"
          : availableDesks / totalDesks <= 0.35
          ? "limited"
          : "available";

      summaries.push({
        date: dateStr,
        totalDesks,
        availableDesks,
        bookedOrHeldDesks: Math.max(0, totalDesks - availableDesks),
        status,
        nextAvailableSlot,
      });
    }

    return summaries;
  }

  static async listPublicCentersWithAvailability(filters?: {
    district?: string;
    mode?: BookingMode;
    search?: string;
  }): Promise<PublicCscCenter[]> {
    const [centers, allBookings] = await Promise.all([
      this.listPublicCenters(filters),
      this.listAllBookings(),
    ]);
    const bookingsByCenter = new Map<string, CscBooking[]>();
    for (const b of allBookings) {
      const list = bookingsByCenter.get(b.centerId) || [];
      list.push(b);
      bookingsByCenter.set(b.centerId, list);
    }

    const enriched = await Promise.all(
      centers.map(async (center) => {
        const centerBookings = bookingsByCenter.get(center.id) || [];
        const centerHolds = await this.listActiveHoldsForCenter(center.id, "online");
        const cal = this.computeCalendarAvailabilityFromData(
          center,
          centerBookings,
          centerHolds,
          3
        );
        const today = cal[0];
        const tomorrow = cal[1];
        const firstDayWithSlot = cal.find((d) => d.availableDesks > 0 && d.nextAvailableSlot);
        return {
          ...center,
          openSlotsToday: today?.availableDesks ?? 0,
          openSlotsTomorrow: tomorrow?.availableDesks ?? 0,
          nextAvailableSlot: firstDayWithSlot
            ? {
                date: firstDayWithSlot.date,
                timeSlot: firstDayWithSlot.nextAvailableSlot!,
                seatLabel: "V1",
              }
            : null,
        };
      })
    );
    return enriched;
  }

  static async cancelBookingByCitizen(
    ticketCode: string,
    customerPhone: string,
    reason?: string
  ): Promise<CscBooking | null> {
    const normalizedTicket = ticketCode.trim().toUpperCase();
    const phoneDigits = customerPhone.replace(/\D/g, "").slice(-10);
    const all = await this.listAllBookings();
    const match = all.find(
      (b) =>
        b.ticketCode.toUpperCase() === normalizedTicket &&
        b.customerPhone.replace(/\D/g, "").slice(-10) === phoneDigits
    );
    if (!match) return null;
    if (match.status === "completed" || match.status === "cancelled" || match.status === "rejected") {
      throw new Error(`CANNOT_CANCEL_${match.status.toUpperCase()}`);
    }

    const updated = await this.updateBookingStatus(match.id, match.centerId, "cancel", reason);
    if (updated) {
      const finalRecord: CscBooking = {
        ...updated,
        cancellationReason: reason?.trim() || "Cancelled by citizen.",
      };
      const dbWrite = getActiveAdminDb();
      if (dbWrite) {
        try {
          await withDevFirestoreTimeout(
            dbWrite
              .collection("cscBookings")
              .doc(match.id)
              .set(stripUndefined(finalRecord), { merge: true }),
            "CscRepository.cancelBookingByCitizen"
          );
        } catch (err) {
          handleFirestoreError("CscRepository.cancelBookingByCitizen", err);
        }
      } else {
        const mem = getMemBookings();
        const idx = mem.findIndex((x) => x.id === match.id);
        if (idx >= 0) mem[idx] = finalRecord;
      }
      this.invalidateBookingsCache();
      return finalRecord;
    }
    return null;
  }
}
