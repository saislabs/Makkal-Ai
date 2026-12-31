import assert from "node:assert/strict";
import { CscRepository } from "../src/lib/repositories/cscRepository";
import { VisitorAnalyticsRepository } from "../src/lib/repositories/visitorAnalyticsRepository";
import { signCscSessionToken, verifyCscSessionToken } from "../src/lib/security/csc-auth";

async function run() {
  console.log("\n=== MAKKAL AI CSC & Movie-Style Slot Booking Verification ===");

  // 1. Register new CSC center -> must start pending_approval and block login
  const reg = await CscRepository.registerCenter({
    centerName: "Velachery Test CSC",
    cscCode: "TN-CHN-9981",
    ownerName: "Surya Test",
    email: "velachery.test@csc.makkal.ai",
    phone: "9840123456",
    district: "Chennai",
    address: "12 Velachery Main Road",
    pincode: "600042",
    countersCount: 3,
    supportsOnline: true,
    supportsOffline: true,
    password: "StrongPass@2026",
  });
  assert.equal(reg.approvalStatus, "pending_approval");
  console.log("✔ CSC registration starts as pending_approval");

  const blockedLogin = await CscRepository.verifyCenterCredentials(
    "velachery.test@csc.makkal.ai",
    "StrongPass@2026"
  );
  assert.equal(blockedLogin.errorCode, "PENDING_ADMIN_APPROVAL");
  console.log("✔ Unapproved CSC login blocked until Admin approval");

  // 2. Admin approves CSC center -> login succeeds & token signs/verifies
  const approved = await CscRepository.updateCenterApproval(reg.id, "approved", "admin@makkal.ai");
  assert.equal(approved?.approvalStatus, "approved");

  const okLogin = await CscRepository.verifyCenterCredentials(
    "velachery.test@csc.makkal.ai",
    "StrongPass@2026"
  );
  assert.equal(okLogin.errorCode, undefined);
  assert.ok(okLogin.center);

  const token = signCscSessionToken({
    centerId: okLogin.center.id,
    cscCode: okLogin.center.cscCode,
    centerName: okLogin.center.centerName,
    email: okLogin.center.email,
    role: "CSC_PARTNER",
    issuedAt: Date.now(),
    expiresAt: Date.now() + 60_000,
  });
  const verifiedToken = verifyCscSessionToken(token);
  assert.equal(verifiedToken?.centerId, okLogin.center.id);
  console.log("✔ Admin approval unlocks CSC login & HMAC session");

  // 3. Movie-style Online customer booking + Offline walk-in conflict & unified CSC view
  const dateStr = "2026-12-31";
  const b1 = await CscRepository.createBooking({
    centerId: okLogin.center.id,
    serviceSlug: "income-certificate",
    serviceTitle_en: "Income Certificate",
    serviceTitle_ta: "வருமானச் சான்றிதழ்",
    customerName: "Anitha",
    customerPhone: "9876501234",
    bookingDate: dateStr,
    timeSlot: "10:00 AM",
    seatLabel: "V1",
    mode: "online",
    bookingSource: "online_customer",
  });
  assert.equal(b1.status, "pending_approval");
  assert.equal(b1.mode, "online");

  const bOffline = await CscRepository.createBooking({
    centerId: okLogin.center.id,
    serviceSlug: "community-certificate",
    serviceTitle_en: "Community Certificate",
    serviceTitle_ta: "சாதிச் சான்றிதழ்",
    customerName: "Walkin Citizen",
    customerPhone: "9876508888",
    bookingDate: dateStr,
    timeSlot: "10:00 AM",
    seatLabel: "C1",
    mode: "offline",
    bookingSource: "offline_walkin",
    autoApprove: true,
  });
  assert.equal(bOffline.mode, "offline");

  await assert.rejects(
    () =>
      CscRepository.createBooking({
        centerId: okLogin.center.id,
        serviceSlug: "income-certificate",
        serviceTitle_en: "Income Certificate",
        serviceTitle_ta: "வருமானச் சான்றிதழ்",
        customerName: "Walkin Conflict",
        customerPhone: "9876509999",
        bookingDate: dateStr,
        timeSlot: "10:00 AM",
        seatLabel: "C1",
        mode: "offline",
        bookingSource: "offline_walkin",
      }),
    /SLOT_ALREADY_BOOKED/
  );
  const centerBookings = await CscRepository.listBookingsForCenter(okLogin.center.id);
  assert.ok(centerBookings.some((b) => b.mode === "online"));
  assert.ok(centerBookings.some((b) => b.mode === "offline"));
  console.log("✔ Customer Online booking + CSC dual Online/Offline inventory & conflict check passed");

  // 4. CSC Approve -> Check-In -> Live Queue Analytics for Admin
  const bApproved = await CscRepository.updateBookingStatus(b1.id, okLogin.center.id, "approve");
  assert.equal(bApproved?.status, "approved");

  const bCheckedIn = await CscRepository.updateBookingStatus(b1.id, okLogin.center.id, "check_in");
  assert.equal(bCheckedIn?.status, "checked_in");
  assert.ok(bCheckedIn?.checkedInAt);

  const analytics = await CscRepository.getQueueAnalytics();
  const inLiveQueue = analytics.liveQueue.some((q) => q.bookingId === b1.id);
  assert.ok(inLiveQueue);
  console.log("✔ Customer check-in appears in Admin live wait-time queue");

  // 5. CSC Center Photo/Location/Phone update
  const updatedProfile = await CscRepository.updateCenterProfile(okLogin.center.id, {
    photoUrl: "https://example.com/csc-photo.jpg",
    address: "99 Updated Main Road, Velachery",
    phone: "9840998877",
  });
  assert.equal(updatedProfile?.photoUrl, "https://example.com/csc-photo.jpg");
  assert.equal(updatedProfile?.phone, "9840998877");
  console.log("✔ CSC center photo, address & phone profile updates cleanly");

  // 6. Daily Website Visitor & Time Spent Telemetry
  await VisitorAnalyticsRepository.recordHeartbeat({
    sessionId: "test-session-alpha-1",
    path: "/schemes/kalaignar-magalir-urimai-thittam",
    deltaSeconds: 45,
    isNewPageView: true,
  });
  const visitorSummary = await VisitorAnalyticsRepository.getDailySummary();
  assert.ok(visitorSummary.todayVisitors >= 1);
  assert.ok(visitorSummary.avgTimeSpentSeconds >= 45);
  console.log("✔ Daily visitor count & average time spent tracked for Admin Panel");

  // 7. 5-Minute Ticket Slot Hold & Conflict Enforcement
  const holdA = await CscRepository.acquireSlotHold({
    centerId: okLogin.center.id,
    bookingDate: dateStr,
    timeSlot: "02:00 PM",
    seatLabel: "V2",
    mode: "online",
    holdToken: "hold-user-alpha-1234",
  });
  assert.equal(holdA.remainingSeconds, 300);

  await assert.rejects(
    () =>
      CscRepository.acquireSlotHold({
        centerId: okLogin.center.id,
        bookingDate: dateStr,
        timeSlot: "02:00 PM",
        seatLabel: "V2",
        mode: "online",
        holdToken: "hold-user-beta-9999",
      }),
    /SLOT_ON_HOLD/
  );

  await assert.rejects(
    () =>
      CscRepository.createBooking({
        centerId: okLogin.center.id,
        serviceSlug: "income-certificate",
        serviceTitle_en: "Income Certificate",
        serviceTitle_ta: "வருமானச் சான்றிதழ்",
        customerName: "Stealer",
        customerPhone: "9876504444",
        bookingDate: dateStr,
        timeSlot: "02:00 PM",
        seatLabel: "V2",
        mode: "online",
        bookingSource: "online_customer",
        holdToken: "hold-user-beta-9999",
      }),
    /SLOT_ON_HOLD/
  );

  const holderBooked = await CscRepository.createBooking({
    centerId: okLogin.center.id,
    serviceSlug: "income-certificate",
    serviceTitle_en: "Income Certificate",
    serviceTitle_ta: "வருமானச் சான்றிதழ்",
    customerName: "Alpha Holder",
    customerPhone: "9876505555",
    bookingDate: dateStr,
    timeSlot: "02:00 PM",
    seatLabel: "V2",
    mode: "online",
    bookingSource: "online_customer",
    holdToken: "hold-user-alpha-1234",
  });
  assert.equal(holderBooked.seatLabel, "V2");
  console.log("✔ 5-minute slot hold blocks others and lets holder confirm booking");

  console.log("\nALL CSC, PROFILE, TELEMETRY & SLOT BOOKING CHECKS PASSED! 🎉\n");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
