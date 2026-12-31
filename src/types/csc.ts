export type CscApprovalStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "suspended";

export type BookingMode = "online" | "offline";

export type BookingSource = "online_customer" | "offline_walkin";

export const SLOT_HOLD_DURATION_MS = 5 * 60 * 1000; // 5 minutes temporary seat lock

export interface SlotHold {
  holdId: string;
  holdToken: string;
  centerId: string;
  bookingDate: string; // YYYY-MM-DD
  timeSlot: string;
  seatLabel: string;
  mode: BookingMode;
  createdAt: number; // epoch ms
  expiresAt: number; // epoch ms
}

export type BookingStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "checked_in"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export interface CscCenter {
  id: string;
  cscCode: string;
  centerName: string;
  centerName_ta?: string;
  ownerName: string;
  email: string;
  phone: string;
  district: string;
  address: string;
  pincode: string;
  landmark?: string;
  photoUrl?: string;
  mapUrl?: string;
  latitude?: number;
  longitude?: number;
  countersCount: number;
  slotDurationMinutes?: number; // Configurable by CSC partner (default 30)
  blockedDates?: string[]; // YYYY-MM-DD holidays
  customTimeSlots?: string[];
  supportsOnline: boolean;
  supportsOffline: boolean;
  openTime: string;
  closeTime: string;
  servicesOffered: string[]; // slugs or "all"
  approvalStatus: CscApprovalStatus;
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
  rating: number;
  reviewCount?: number;
  passwordHash?: string; // Never returned in public/API responses
  createdAt: string;
  updatedAt: string;
}

export type PublicCscCenter = Omit<CscCenter, "passwordHash" | "email"> & {
  nextAvailableSlot?: {
    date: string;
    timeSlot: string;
    seatLabel: string;
  } | null;
  openSlotsToday?: number;
  openSlotsTomorrow?: number;
};

export interface DateAvailabilitySummary {
  date: string; // YYYY-MM-DD
  totalDesks: number;
  availableDesks: number;
  bookedOrHeldDesks: number;
  status: "available" | "limited" | "full" | "holiday" | "past";
  nextAvailableSlot?: string | null;
}

export interface CscBooking {
  id: string;
  ticketCode: string; // e.g. TKT-TN-482910
  qrToken?: string; // Non-sensitive verification token
  centerId: string;
  centerName: string;
  district: string;
  serviceSlug: string;
  serviceTitle_en: string;
  serviceTitle_ta: string;
  customerName: string;
  customerPhone: string;
  customerNotes?: string;
  docsReadyChecked?: boolean;
  consentAccepted?: boolean;
  bookingDate: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "10:00 AM"
  seatLabel: string; // e.g. "V1" or "C1"
  mode: BookingMode;
  bookingSource: BookingSource;
  status: BookingStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  checkedInAt?: string; // Timestamp when customer arrived / joined queue
  serviceStartedAt?: string;
  completedAt?: string;
}

export interface InAppNotification {
  id: string;
  type:
    | "slot_reserved"
    | "hold_expiring"
    | "booking_submitted"
    | "booking_confirmed"
    | "booking_rejected"
    | "booking_cancelled"
    | "booking_completed";
  title_en: string;
  title_ta: string;
  message_en: string;
  message_ta: string;
  ticketCode?: string;
  createdAt: string;
  read?: boolean;
}

export interface CscQueueAnalytics {
  totalCenters: number;
  pendingCenters: number;
  approvedCenters: number;
  rejectedCenters: number;
  waitingCustomersCount: number;
  inProgressCustomersCount: number;
  pendingBookingsCount: number;
  completedTodayCount: number;
  onlineBookingsCount: number;
  offlineBookingsCount: number;
  avgWaitMinutes: number;
  maxCurrentWaitMinutes: number;
  liveQueue: Array<{
    bookingId: string;
    ticketCode: string;
    customerName: string;
    serviceTitle_en: string;
    centerId: string;
    centerName: string;
    district: string;
    mode: BookingMode;
    bookingSource: BookingSource;
    status: BookingStatus;
    checkedInAt: string;
    waitMinutes: number;
    timeSlot: string;
    seatLabel: string;
  }>;
}

export const SLOT_TIME_GROUPS = [
  {
    period: "Morning",
    period_ta: "காலை",
    slots: ["09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM"],
  },
  {
    period: "Afternoon",
    period_ta: "மதியம்",
    slots: ["02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM"],
  },
  {
    period: "Evening",
    period_ta: "மாலை",
    slots: ["05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM"],
  },
] as const;
