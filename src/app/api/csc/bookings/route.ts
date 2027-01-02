import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthenticatedCscSession } from "@/lib/security/csc-auth";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { cscWalkinBookingSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  apiError,
  apiForbidden,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getAuthenticatedCscSession();
    if (!session) return apiUnauthorized("CSC Partner login required");

    const center = await CscRepository.getCenterById(session.centerId);
    if (!center || center.approvalStatus !== "approved") {
      return apiForbidden("CSC center account must be approved.");
    }

    const bookings = await CscRepository.listBookingsForCenter(center.id);
    return apiSuccess(bookings);
  } catch (err) {
    return apiServerError("Failed to load CSC bookings", err);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  try {
    const session = await getAuthenticatedCscSession();
    if (!session) return apiUnauthorized("CSC Partner login required");

    const center = await CscRepository.getCenterById(session.centerId);
    if (!center || center.approvalStatus !== "approved") {
      return apiForbidden("CSC center account must be approved.");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }

    const parsed = cscWalkinBookingSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    const created = await CscRepository.createBooking({
      centerId: center.id,
      serviceSlug: parsed.data.serviceSlug,
      serviceTitle_en: parsed.data.serviceTitle_en,
      serviceTitle_ta: parsed.data.serviceTitle_ta || parsed.data.serviceTitle_en,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      customerNotes: parsed.data.customerNotes,
      bookingDate: parsed.data.bookingDate,
      timeSlot: parsed.data.timeSlot,
      seatLabel: parsed.data.seatLabel,
      mode: parsed.data.mode,
      bookingSource: "offline_walkin",
      autoApprove: true,
    });

    revalidatePath("/book");
    revalidatePath("/csc/dashboard");

    if (parsed.data.autoCheckIn) {
      const checkedIn = await CscRepository.updateBookingStatus(created.id, center.id, "check_in");
      return apiSuccess(
        checkedIn || created,
        "Walk-in booking recorded and customer checked into queue.",
        undefined,
        201
      );
    }

    return apiSuccess(created, "Walk-in booking recorded.", undefined, 201);
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.includes("SLOT_ALREADY_BOOKED")) {
      return apiError("This slot/seat is already occupied.", "SLOT_ALREADY_BOOKED", 409);
    }
    if (msg.includes("CENTER_HOLIDAY_BLOCKED")) {
      return apiError("Selected date is blocked as a holiday.", "CENTER_HOLIDAY_BLOCKED", 400);
    }
    if (msg.includes("DUPLICATE_BOOKING")) {
      return apiError("Duplicate booking exists for this citizen today.", "DUPLICATE_BOOKING", 409);
    }
    return apiServerError("Failed to record walk-in booking", err);
  }
}
