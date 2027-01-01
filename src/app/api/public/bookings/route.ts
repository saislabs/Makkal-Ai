import { NextRequest } from "next/server";
import { CscRepository, maskPhoneNumber } from "@/lib/repositories/cscRepository";
import { publicBookingCancelSchema, publicBookingCreateSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { notifyBookingLifecycleEvent } from "@/lib/notifications/dispatch";
import {
  apiError,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api-response";
import { BookingMode } from "@/types/csc";

function maskCitizenName(name?: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Citizen";
  return parts
    .map((p) => (p.length <= 2 ? `${p[0]}*` : `${p.slice(0, 2)}${"*".repeat(Math.min(4, p.length - 2))}`))
    .join(" ");
}

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const centerId = searchParams.get("centerId");
    const date = searchParams.get("date");
    const calendarParam = searchParams.get("calendar");
    const rawMode = searchParams.get("mode");
    const mode: BookingMode | undefined =
      rawMode === "online" || rawMode === "offline" ? rawMode : undefined;

    // 1a. Multi-day calendar availability summary for a CSC center
    if (centerId && calendarParam) {
      const daysCount = Math.min(Math.max(parseInt(calendarParam, 10) || 21, 1), 35);
      const calendar = await CscRepository.getCenterCalendarAvailability(centerId, daysCount);
      return apiSuccess({ centerId, calendar, serverNow: Date.now() });
    }

    // 1b. Single-date slot availability query (privacy-safe: returns occupied + 5-min held seat keys)
    if (centerId && date) {
      const holdToken = searchParams.get("holdToken") || undefined;
      const availability = await CscRepository.getSeatAvailability(centerId, date, mode, holdToken);
      return apiSuccess({ centerId, date, serverNow: Date.now(), ...availability });
    }

    // 2. Customer tracking query by ticketCode or 10-digit phone (rate-limited)
    const ticket = searchParams.get("ticket") || undefined;
    const phone = searchParams.get("phone") || undefined;
    const last4 = (searchParams.get("last4") || "").replace(/\D/g, "").slice(0, 4);
    if (!ticket && !phone) {
      return apiError("Provide ticket code or mobile number to track", "MISSING_QUERY", 400);
    }

    const clientIp = getClientIp(req);
    const trackRate = await checkRateLimit(`public_booking_track:${clientIp}`, 30, 60 * 1000);
    if (!trackRate.success) {
      return apiError(
        `Too many tracking checks. Please wait ${trackRate.resetInSeconds} seconds.`,
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    const [matches, allBookings, publicCenters] = await Promise.all([
      CscRepository.findBookingForTracking({ ticketCode: ticket, phone }),
      CscRepository.listAllBookings(),
      CscRepository.listPublicCenters(),
    ]);

    const centerMap = new Map(publicCenters.map((c) => [c.id, c]));
    const nowMs = Date.now();

    const safeBookings = matches.map((b) => {
      const phoneVerified =
        Boolean(phone && phone.replace(/\D/g, "").slice(-10) === b.customerPhone.replace(/\D/g, "").slice(-10)) ||
        Boolean(last4 && last4.length === 4 && b.customerPhone.endsWith(last4));
      const waitMinutes =
        b.checkedInAt && (b.status === "checked_in" || b.status === "in_progress")
          ? Math.max(0, Math.round((nowMs - new Date(b.checkedInAt).getTime()) / 60_000))
          : 0;

      let queuePosition: number | null = null;
      let aheadCount = 0;

      const activeCenterQueue = allBookings
        .filter(
          (item) =>
            item.centerId === b.centerId &&
            item.bookingDate === b.bookingDate &&
            (item.status === "checked_in" || item.status === "in_progress")
        )
        .sort((x, y) => {
          const tx = new Date(x.checkedInAt || x.createdAt).getTime();
          const ty = new Date(y.checkedInAt || y.createdAt).getTime();
          return tx - ty;
        });

      const centerWaitingTotal = activeCenterQueue.length;
      if (b.status === "checked_in" || b.status === "in_progress") {
        const idx = activeCenterQueue.findIndex((item) => item.id === b.id);
        if (idx >= 0) {
          queuePosition = idx + 1;
          aheadCount = idx;
        }
      }

      const center = centerMap.get(b.centerId);
      const estimatedWaitMinutes =
        b.status === "in_progress"
          ? 0
          : b.status === "checked_in"
          ? Math.max(5, aheadCount * 10)
          : b.status === "approved"
          ? Math.max(5, centerWaitingTotal * 8)
          : null;

      return {
        ...b,
        customerName: phoneVerified ? b.customerName : maskCitizenName(b.customerName),
        customerPhone: maskPhoneNumber(b.customerPhone),
        customerNotes: phoneVerified ? b.customerNotes : undefined,
        privacyMasked: !phoneVerified,
        waitMinutes,
        queuePosition,
        aheadCount,
        centerWaitingTotal,
        estimatedWaitMinutes,
        centerMeta: center
          ? {
              address: center.address,
              pincode: center.pincode,
              phone: center.phone,
              openTime: center.openTime,
              closeTime: center.closeTime,
              mapUrl: center.mapUrl,
              countersCount: center.countersCount,
              rating: center.rating,
            }
          : null,
      };
    });

    return apiSuccess(safeBookings);
  } catch (err) {
    return apiServerError("Failed to query bookings", err);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const clientIp = getClientIp(req);
  const createRate = await checkRateLimit(`public_booking_create:${clientIp}`, 12, 60 * 1000);
  if (!createRate.success) {
    return apiError(
      `Too many booking attempts. Please wait ${createRate.resetInSeconds} seconds before retrying.`,
      "RATE_LIMIT_EXCEEDED",
      429
    );
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }

    const parsed = publicBookingCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    if (parsed.data.mode === "offline") {
      return apiError(
        "Customer slot booking is Online only. Offline walk-in slots are handled directly at CSC Centers.",
        "ONLINE_ONLY_CUSTOMER_BOOKING",
        400
      );
    }

    const booking = await CscRepository.createBooking({
      ...parsed.data,
      mode: "online",
      serviceTitle_ta: parsed.data.serviceTitle_ta || parsed.data.serviceTitle_en,
      bookingSource: "online_customer",
      autoApprove: false,
    });

    notifyBookingLifecycleEvent("booking_submitted", booking);

    return apiSuccess(
      booking,
      "Slot booked! Waiting for CSC Center approval.",
      undefined,
      201
    );
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.includes("SLOT_ALREADY_BOOKED")) {
      return apiError(
        "This slot/counter seat was just booked. Please select another seat or time.",
        "SLOT_ALREADY_BOOKED",
        409
      );
    }
    if (msg.includes("DUPLICATE_BOOKING")) {
      return apiError(
        "An active appointment already exists for this mobile number and service on this date.",
        "DUPLICATE_BOOKING",
        409
      );
    }
    if (msg.includes("CENTER_HOLIDAY_BLOCKED")) {
      return apiError(
        "This CSC center is closed / blocked for holiday on the selected date.",
        "CENTER_HOLIDAY_BLOCKED",
        400
      );
    }
    if (msg.includes("SLOT_TIME_PASSED")) {
      return apiError(
        "Selected appointment slot has already passed. Please pick an upcoming slot.",
        "SLOT_TIME_PASSED",
        400
      );
    }
    if (msg.includes("SLOT_ON_HOLD")) {
      return apiError(
        "This seat is temporarily held by another citizen (up to 5 mins). Please pick another green seat.",
        "SLOT_ON_HOLD",
        409
      );
    }
    if (msg.includes("CSC_CENTER_NOT_AVAILABLE")) {
      return apiError("Selected CSC center is not approved or unavailable.", "CENTER_UNAVAILABLE", 404);
    }
    if (msg.includes("ONLINE_MODE_UNSUPPORTED") || msg.includes("OFFLINE_MODE_UNSUPPORTED")) {
      return apiError("Selected booking mode is not supported by this CSC center.", "MODE_UNSUPPORTED", 400);
    }
    return apiServerError("Unable to create slot booking", err);
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const clientIp = getClientIp(req);
  const cancelRate = await checkRateLimit(`public_booking_cancel:${clientIp}`, 15, 60 * 1000);
  if (!cancelRate.success) {
    return apiError(
      `Too many cancellation requests. Please wait ${cancelRate.resetInSeconds} seconds.`,
      "RATE_LIMIT_EXCEEDED",
      429
    );
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }

    const parsed = publicBookingCancelSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    const cancelled = await CscRepository.cancelBookingByCitizen(
      parsed.data.ticketCode,
      parsed.data.customerPhone,
      parsed.data.reason
    );

    if (!cancelled) {
      return apiNotFound(
        "No matching appointment found for that Ticket ID and registered mobile number."
      );
    }

    notifyBookingLifecycleEvent("booking_cancelled", cancelled, {
      reason: parsed.data.reason,
    });

    return apiSuccess(cancelled, "Appointment cancelled successfully. Slot is now released.");
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.startsWith("CANNOT_CANCEL_")) {
      return apiError("This booking can no longer be cancelled.", msg, 409);
    }
    return apiServerError("Unable to cancel booking", err);
  }
}
