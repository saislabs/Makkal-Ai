import type { CscBooking } from "@/types/csc";

export type BookingNotificationEvent =
  | "booking_submitted"
  | "booking_approved"
  | "booking_rejected"
  | "booking_checked_in"
  | "booking_in_progress"
  | "booking_completed"
  | "booking_cancelled";

function maskMobileForNotification(phone?: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return `******${digits.slice(-4)}`;
}

/**
 * Fires non-blocking booking lifecycle notifications to a configurable
 * SMS / WhatsApp / Email webhook when `BOOKING_NOTIFICATION_WEBHOOK_URL` is configured.
 */
export function notifyBookingLifecycleEvent(
  event: BookingNotificationEvent,
  booking: CscBooking,
  extra?: { reason?: string }
): void {
  const webhookUrl = process.env.BOOKING_NOTIFICATION_WEBHOOK_URL?.trim();
  const payload = {
    event,
    ticketCode: booking.ticketCode,
    bookingId: booking.id,
    centerId: booking.centerId,
    centerName: booking.centerName,
    serviceSlug: booking.serviceSlug,
    serviceTitle_en: booking.serviceTitle_en,
    bookingDate: booking.bookingDate,
    timeSlot: booking.timeSlot,
    seatLabel: booking.seatLabel,
    status: booking.status,
    maskedPhone: maskMobileForNotification(booking.customerPhone),
    reason: extra?.reason,
    timestamp: new Date().toISOString(),
  };

  if (!webhookUrl) {
    if (process.env.NODE_ENV !== "test") {
      console.info(`[BookingNotify] ${event} -> ${booking.ticketCode} (${booking.status})`);
    }
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.BOOKING_NOTIFICATION_SECRET
        ? { "X-Makkal-Notify-Secret": process.env.BOOKING_NOTIFICATION_SECRET }
        : {}),
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
  })
    .catch((err) => {
      console.warn("[BookingNotify] Webhook delivery skipped:", err?.message || err);
    })
    .finally(() => clearTimeout(timer));
}
