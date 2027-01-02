import { z } from "zod";

export const cscRegisterSchema = z.object({
  centerName: z.string().trim().min(3, "Center name must be at least 3 characters").max(120),
  centerName_ta: z.string().trim().max(160).optional(),
  cscCode: z
    .string()
    .trim()
    .min(4, "CSC / e-Sevai ID code is required")
    .max(40)
    .regex(/^[a-zA-Z0-9_-]+$/, "CSC Code can only contain letters, numbers, - and _"),
  ownerName: z.string().trim().min(2, "Operator/Owner name is required").max(80),
  email: z.string().trim().email("Valid email is required").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  district: z.string().trim().min(2, "District is required").max(60),
  address: z.string().trim().min(6, "Center address is required").max(250),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
  landmark: z.string().trim().max(120).optional(),
  photoUrl: z.string().trim().max(300000).optional(),
  mapUrl: z.string().trim().max(300).optional(),
  countersCount: z.number().int().min(1).max(12).default(3),
  slotDurationMinutes: z.number().int().min(15).max(90).optional(),
  openTime: z.string().trim().min(4).max(20).optional(),
  closeTime: z.string().trim().min(4).max(20).optional(),
  servicesOffered: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
  supportsOnline: z.boolean().default(true),
  supportsOffline: z.boolean().default(true),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const cscLoginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const cscApprovalActionSchema = z.object({
  centerId: z.string().trim().min(2).max(120),
  status: z.enum(["approved", "rejected", "suspended", "pending_approval"]),
  reason: z.string().trim().max(300).optional(),
});

export const cscDeleteSchema = z
  .object({
    centerId: z.string().trim().min(2, "CSC center ID is required").max(120).optional(),
    bookingId: z.string().trim().min(2, "Booking ID is required").max(120).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .refine((v) => Boolean(v.centerId || v.bookingId), {
    message: "Either centerId or bookingId is required",
  });

export const publicBookingCreateSchema = z.object({
  centerId: z.string().trim().min(2).max(120),
  serviceSlug: z.string().trim().min(2).max(120),
  serviceTitle_en: z.string().trim().min(2).max(160),
  serviceTitle_ta: z.string().trim().max(160).optional().default(""),
  customerName: z.string().trim().min(2, "Your name is required").max(80),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  customerNotes: z.string().trim().max(300).optional(),
  docsReadyChecked: z.boolean().optional(),
  consentAccepted: z.boolean().optional(),
  bookingDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  timeSlot: z.string().trim().min(4).max(20),
  seatLabel: z.string().trim().min(2).max(10),
  mode: z.enum(["online", "offline"]).optional().default("online"),
  holdToken: z.string().trim().min(8).max(120).optional(),
});

export const publicBookingCancelSchema = z.object({
  ticketCode: z.string().trim().min(5).max(40),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter the 10-digit registered mobile number to verify cancellation"),
  reason: z.string().trim().max(250).optional(),
});

export const slotHoldCreateSchema = z.object({
  centerId: z.string().trim().min(2).max(120),
  bookingDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  timeSlot: z.string().trim().min(4).max(20),
  seatLabel: z.string().trim().min(2).max(10),
  mode: z.enum(["online", "offline"]).optional().default("online"),
  holdToken: z.string().trim().min(8, "Hold token is required").max(120),
});

export const cscWalkinBookingSchema = publicBookingCreateSchema.omit({ centerId: true }).extend({
  autoCheckIn: z.boolean().optional().default(true),
});

export const cscBookingActionSchema = z.object({
  action: z.enum(["approve", "reject", "check_in", "start_service", "complete", "no_show", "cancel"]),
  reason: z.string().trim().max(250).optional(),
});

export const cscProfileUpdateSchema = z.object({
  centerName: z.string().trim().min(3).max(120),
  centerName_ta: z.string().trim().max(160).optional(),
  ownerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  district: z.string().trim().min(2).max(60),
  address: z.string().trim().min(6).max(250),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
  landmark: z.string().trim().max(120).optional(),
  photoUrl: z.string().trim().max(300000).optional(),
  mapUrl: z.string().trim().max(300).optional(),
  openTime: z.string().trim().min(4).max(20).optional(),
  closeTime: z.string().trim().min(4).max(20).optional(),
  countersCount: z.number().int().min(1).max(12),
  slotDurationMinutes: z.number().int().min(15).max(90).optional(),
  blockedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(60).optional(),
  customTimeSlots: z.array(z.string().trim().min(4).max(20)).max(32).optional(),
  supportsOnline: z.boolean(),
  supportsOffline: z.boolean(),
});

export const adminBookingActionSchema = z.object({
  bookingId: z.string().trim().min(2).max(120),
  centerId: z.string().trim().min(2).max(120),
  action: z.enum(["approve", "reject", "check_in", "start_service", "complete", "no_show", "cancel"]),
  reason: z.string().trim().max(250).optional(),
});
