import { NextRequest } from "next/server";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { slotHoldCreateSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { apiError, apiServerError, apiSuccess, apiValidationError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const clientIp = getClientIp(req);
  const rateLimit = await checkRateLimit(`slot_hold:${clientIp}`, 30, 60 * 1000);
  if (!rateLimit.success) {
    return apiError(
      `Too many slot hold requests. Please wait ${rateLimit.resetInSeconds} seconds before trying again.`,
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

    const parsed = slotHoldCreateSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    if (parsed.data.mode === "offline") {
      return apiError(
        "Customer slot hold is available for Online slots only.",
        "ONLINE_ONLY_CUSTOMER_BOOKING",
        400
      );
    }

    const result = await CscRepository.acquireSlotHold({
      ...parsed.data,
      mode: "online",
    });

    const availability = await CscRepository.getSeatAvailability(
      parsed.data.centerId,
      parsed.data.bookingDate,
      "online",
      parsed.data.holdToken
    );

    return apiSuccess(
      {
        ...result,
        serverNow: Date.now(),
        bookedKeys: availability.bookedKeys,
        heldByOthersKeys: availability.heldByOthersKeys,
      },
      "Slot held for 5 minutes! Complete your details before the timer ends."
    );
  } catch (err: any) {
    const msg = typeof err?.message === "string" ? err.message : "";
    if (msg.includes("SLOT_ALREADY_BOOKED")) {
      return apiError("This slot seat is already booked.", "SLOT_ALREADY_BOOKED", 409);
    }
    if (msg.includes("CENTER_HOLIDAY_BLOCKED")) {
      return apiError("Selected date is a CSC holiday/closed day.", "CENTER_HOLIDAY_BLOCKED", 400);
    }
    if (msg.includes("SLOT_TIME_PASSED")) {
      return apiError("Selected slot time has already passed. Please choose an upcoming time slot.", "SLOT_TIME_PASSED", 400);
    }
    if (msg.includes("SLOT_ON_HOLD")) {
      const secs = msg.split(":")[1] || "300";
      return apiError(
        `This seat is currently on a 5-minute hold by another citizen (~${secs}s left).`,
        "SLOT_ON_HOLD",
        409
      );
    }
    if (msg.includes("CSC_CENTER_NOT_AVAILABLE")) {
      return apiError("Selected CSC center is unavailable.", "CENTER_UNAVAILABLE", 404);
    }
    return apiServerError("Failed to place 5-minute slot hold", err);
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  try {
    const { searchParams } = new URL(req.url);
    let holdToken = searchParams.get("holdToken") || "";
    if (!holdToken) {
      try {
        const body = (await req.json()) as { holdToken?: string };
        holdToken = body?.holdToken || "";
      } catch {
        // Optional body
      }
    }
    if (!holdToken || holdToken.length < 8) {
      return apiError("Valid holdToken is required", "MISSING_HOLD_TOKEN", 400);
    }

    await CscRepository.releaseSlotHold(holdToken);
    return apiSuccess({ released: true }, "Slot hold released.");
  } catch (err) {
    return apiServerError("Failed to release slot hold", err);
  }
}
