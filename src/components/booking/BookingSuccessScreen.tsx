"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CscBooking, PublicCscCenter } from "@/types/csc";
import { GovernmentService } from "@/types/service";
import { BookingQrCode } from "./BookingQrCode";
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCheck2,
  Lock,
  Navigation,
  PhoneCall,
  Printer,
  RefreshCw,
  Share2,
  Ticket,
  XCircle,
} from "lucide-react";

interface BookingSuccessScreenProps {
  booking: CscBooking;
  center: PublicCscCenter | null;
  service: GovernmentService | null;
  language: "ta" | "en";
  onBookAnother: () => void;
}

function toIcsTimestamp(dateStr: string, timeSlot: string): { start: string; end: string } {
  const m = timeSlot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hh = m ? parseInt(m[1], 10) : 10;
  const mm = m ? parseInt(m[2], 10) : 0;
  if (m && m[3].toUpperCase() === "PM" && hh !== 12) hh += 12;
  if (m && m[3].toUpperCase() === "AM" && hh === 12) hh = 0;

  const cleanDate = dateStr.replace(/-/g, "");
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = `${cleanDate}T${pad(hh)}${pad(mm)}00`;
  const endMins = hh * 60 + mm + 30;
  const endHh = Math.floor(endMins / 60) % 24;
  const endMm = endMins % 60;
  const end = `${cleanDate}T${pad(endHh)}${pad(endMm)}00`;
  return { start, end };
}

export const BookingSuccessScreen: React.FC<BookingSuccessScreenProps> = ({
  booking,
  center,
  service,
  language,
  onBookAnother,
}) => {
  const isTa = language === "ta";
  const [liveBooking, setLiveBooking] = useState<CscBooking>(booking);
  const [copied, setCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [checkingNow, setCheckingNow] = useState(false);

  useEffect(() => {
    setLiveBooking(booking);
  }, [booking]);

  const phoneLast4 = booking.customerPhone.replace(/\D/g, "").slice(-4);

  const checkLiveStatus = React.useCallback(async (manual = false) => {
    if (manual) setCheckingNow(true);
    try {
      const qs = `ticket=${encodeURIComponent(booking.ticketCode)}${
        phoneLast4.length === 4 ? `&last4=${encodeURIComponent(phoneLast4)}` : ""
      }`;
      const res = await fetch(`/api/public/bookings?${qs}`, { cache: "no-store" });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data) && json.data[0]) {
        setLiveBooking((prev) => ({ ...prev, ...json.data[0] }));
      }
    } catch {
      // Ignore silent polling network glitch
    } finally {
      if (manual) setCheckingNow(false);
    }
  }, [booking.ticketCode, phoneLast4]);

  // Poll every 5 seconds while booking is awaiting CSC Center approval
  useEffect(() => {
    if (liveBooking.status !== "pending_approval") return;
    const timer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        checkLiveStatus(false);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [liveBooking.status, checkLiveStatus]);

  const isPendingApproval = liveBooking.status === "pending_approval";
  const isRejected = liveBooking.status === "rejected" || liveBooking.status === "cancelled";
  const isApprovedOrActive =
    liveBooking.status === "approved" ||
    liveBooking.status === "checked_in" ||
    liveBooking.status === "in_progress" ||
    liveBooking.status === "completed";

  const qrPayload = `/track-booking?ticket=${encodeURIComponent(liveBooking.ticketCode)}&v=${encodeURIComponent(
    liveBooking.qrToken || liveBooking.id.slice(-8)
  )}`;

  const mapHref = center
    ? center.mapUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${center.centerName} ${center.address} ${center.district} ${center.pincode}`
      )}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${liveBooking.centerName} ${liveBooking.district}`
      )}`;

  const handleDownloadIcs = () => {
    if (!isApprovedOrActive) return;
    const { start, end } = toIcsTimestamp(liveBooking.bookingDate, liveBooking.timeSlot);
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MAKKAL AI//Smart CSC Booking//EN",
      "BEGIN:VEVENT",
      `UID:${liveBooking.ticketCode}@makkal.ai`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:CSC Appointment - ${liveBooking.serviceTitle_en} (${liveBooking.ticketCode})`,
      `LOCATION:${liveBooking.centerName}, ${center?.address || liveBooking.district}`,
      `DESCRIPTION:Desk ${liveBooking.seatLabel} | Booking ID ${liveBooking.ticketCode}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MAKKAL-AI-${liveBooking.ticketCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReceipt = () => {
    if (!isApprovedOrActive) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>MAKKAL AI Receipt ${liveBooking.ticketCode}</title>
    <style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#172B4D;background:#F3F6FA}
    .card{max-width:640px;margin:0 auto;background:#fff;border:2px solid #16A36A;border-radius:16px;padding:24px}
    h1{color:#0B2D55;margin:0 0 8px}.badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#DCFCE7;color:#166534;font-weight:700;font-size:12px}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}
    .box{background:#F3F6FA;padding:10px;border-radius:8px;font-size:13px}</style></head>
    <body><div class="card"><h1>MAKKAL AI • Approved CSC Receipt</h1>
    <p><strong>Booking ID:</strong> ${liveBooking.ticketCode} &nbsp; <span class="badge">APPROVED</span></p>
    <div class="meta">
      <div class="box"><strong>Citizen:</strong><br>${booking.customerName}</div>
      <div class="box"><strong>Service:</strong><br>${liveBooking.serviceTitle_en}</div>
      <div class="box"><strong>CSC Centre:</strong><br>${liveBooking.centerName}<br>${center?.address || ""} (${liveBooking.district})</div>
      <div class="box"><strong>Date, Time & Desk:</strong><br>${liveBooking.bookingDate} • ${liveBooking.timeSlot} • Desk ${liveBooking.seatLabel}</div>
    </div>
    <p style="margin-top:16px;font-size:12px">Carry original required documents 10 minutes before your slot time. Track live queue at /track-booking.</p>
    </div></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MAKKAL-AI-Receipt-${liveBooking.ticketCode}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (!isApprovedOrActive) return;
    const shareText = `MAKKAL AI Approved CSC Booking ${liveBooking.ticketCode} • ${liveBooking.serviceTitle_en} on ${liveBooking.bookingDate} at ${liveBooking.timeSlot} (Desk ${liveBooking.seatLabel}) – ${liveBooking.centerName}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "MAKKAL AI Approved Receipt", text: shareText });
        return;
      } catch {}
    }
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setSharedCopied(true);
    setTimeout(() => setSharedCopied(false), 2000);
  };

  const docs = service?.required_documents || [];

  return (
    <div
      className={`bg-white rounded-3xl border-2 shadow-xl overflow-hidden animate-scale-in ${
        isPendingApproval
          ? "border-[#E8A317]"
          : isRejected
          ? "border-[#DC4545]"
          : "border-[#16A36A]"
      }`}
    >
      {/* Header */}
      <div
        className={`text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isPendingApproval
            ? "bg-gradient-to-r from-[#0B2D55] via-[#102A56] to-[#B45309]"
            : isRejected
            ? "bg-gradient-to-r from-[#7F1D1D] to-[#DC4545]"
            : "bg-gradient-to-r from-[#0B2D55] to-[#16A36A]"
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            {isPendingApproval ? (
              <Clock className="w-6 h-6 text-[#FFB800] animate-pulse" />
            ) : isRejected ? (
              <XCircle className="w-6 h-6 text-white" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-emerald-300" />
            )}
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider font-bold text-[#FFB800]">
              {isPendingApproval
                ? isTa
                  ? "முன்பதிவு சமர்ப்பிக்கப்பட்டது • CSC ஒப்புதல் நிலுவையில்"
                  : "BOOKING SUBMITTED • PENDING CSC APPROVAL"
                : isRejected
                ? isTa
                  ? "CSC மையத்தால் நிராகரிக்கப்பட்டது"
                  : "BOOKING DECLINED BY CSC"
                : isTa
                ? "CSC மையம் ஒப்புதல் அளித்தது • ரசீது தயார்!"
                : "APPROVED BY CSC • RECEIPT READY!"}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="text-xl sm:text-2xl font-extrabold">{liveBooking.ticketCode}</h2>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(liveBooking.ticketCode).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-[10px] font-bold inline-flex items-center gap-1 print:hidden"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? (isTa ? "நகலெடுத்தது" : "Copied") : isTa ? "நகலெடு" : "Copy"}</span>
              </button>
            </div>
          </div>
        </div>

        <span
          className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold self-start sm:self-center shrink-0 ${
            isPendingApproval
              ? "bg-[#FFB800] text-[#0B2D55]"
              : isRejected
              ? "bg-white text-[#DC4545]"
              : "bg-white text-[#16A36A]"
          }`}
        >
          {isApprovedOrActive
            ? isTa
              ? "ஒப்புதல் அளிக்கப்பட்டது"
              : "Approved & Confirmed"
            : isRejected
            ? isTa
              ? "நிராகரிக்கப்பட்டது"
              : "Rejected"
            : isTa
            ? "ஒப்புதல் நிலுவை (Pending)"
            : "Pending Approval"}
        </span>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-6 space-y-5">
        {/* Live Pending Approval Gate Banner */}
        {isPendingApproval && (
          <div className="p-4 rounded-2xl bg-[#FFFBEB] border-2 border-[#E8A317]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="text-xs space-y-0.5">
                <div className="font-extrabold text-[#0B2D55]">
                  {isTa
                    ? "CSC மையத்தின் ஒப்புதலுக்காகக் காத்திருக்கிறது..."
                    : "Waiting for CSC Partner Approval"}
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {isTa
                    ? "உங்கள் முன்பதிவு CSC மையத்திற்கு அனுப்பப்பட்டது. மையம் ஒப்புதல் (Approve) வழங்கியவுடன் Receipt Download & Share தானாகத் திறக்கும்."
                    : "Your slot request is submitted. Once the CSC Partner approves your booking, your Download Receipt & Share pass will unlock automatically here."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => checkLiveStatus(true)}
              disabled={checkingNow}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-xs font-extrabold text-[#0B2D55] inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingNow ? "animate-spin" : ""}`} />
              <span>{isTa ? "நிலை சரிபார்" : "Check Approval"}</span>
            </button>
          </div>
        )}

        {isRejected && liveBooking.rejectionReason && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
            <strong>{isTa ? "காரணம்:" : "Reason:"}</strong> {liveBooking.rejectionReason}
          </div>
        )}

        {/* Details + QR Pass (QR shown cleanly once Approved, Pending badge before approval) */}
        <div className="flex flex-col md:flex-row items-center md:items-start gap-5 sm:gap-6">
          {isApprovedOrActive ? (
            <div className="flex flex-col items-center gap-2 shrink-0 animate-scale-in">
              <BookingQrCode value={qrPayload} size={136} />
              <span className="text-[10px] font-bold text-[#16A36A]">
                {isTa ? "அங்கீகரிக்கப்பட்ட QR பாஸ்" : "Approved Entry QR Pass"}
              </span>
            </div>
          ) : (
            <div className="w-36 h-36 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 flex flex-col items-center justify-center text-center p-3 shrink-0 gap-1.5">
              <Ticket className="w-7 h-7 text-amber-600" />
              <span className="text-[10px] font-extrabold text-amber-900">
                {isPendingApproval
                  ? isTa
                    ? "ஒப்புதலுக்குப் பின் ரசீது & QR திறக்கும்"
                    : "Receipt & QR unlock after CSC Approval"
                  : isTa
                  ? "முன்பதிவு முடிந்தது"
                  : "Slot Inactive"}
              </span>
            </div>
          )}

          <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
              <div className="text-slate-500">{isTa ? "குடிமகன்" : "Citizen"}</div>
              <div className="font-extrabold text-[#172B4D] mt-0.5">{booking.customerName}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
              <div className="text-slate-500">{isTa ? "சேவை" : "Service"}</div>
              <div className="font-extrabold text-[#172B4D] mt-0.5">
                {isTa ? liveBooking.serviceTitle_ta : liveBooking.serviceTitle_en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
              <div className="text-slate-500">{isTa ? "தேதி & நேரம்" : "Date & Time"}</div>
              <div className="font-extrabold text-[#0B2D55] mt-0.5">
                {liveBooking.bookingDate} • {liveBooking.timeSlot}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#EAF3FF] border border-[#1267C5]/30">
              <div className="text-slate-500">{isTa ? "கவுண்டர் எண்" : "Reserved Desk"}</div>
              <div className="font-extrabold text-[#1267C5] text-sm mt-0.5">
                {liveBooking.seatLabel} (ONLINE)
              </div>
            </div>
            <div className="sm:col-span-2 p-3 rounded-xl bg-[#F3F6FA] border border-slate-200 space-y-1">
              <div className="font-extrabold text-[#172B4D]">{liveBooking.centerName}</div>
              {center && (
                <div className="text-slate-600">
                  {center.address}, {center.district} – {center.pincode} • 📞 {center.phone}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Required Documents Checklist Reminder */}
        {docs.length > 0 && (
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2 text-xs">
            <div className="font-extrabold text-[#0B2D55] flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[#16A36A]" />
              <span>
                {isTa ? "மையத்திற்கு எடுத்துச் செல்ல வேண்டிய ஆவணங்கள்:" : "Original Documents to Bring:"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {docs.map((d) => (
                <span key={d.id} className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 font-semibold text-[#172B4D]">
                  ✓ {isTa ? d.name_ta : d.name_en}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Toolbar — Receipt Download & Share ONLY after CSC Partner Approval */}
        <div className="flex flex-wrap gap-2.5 pt-2 print:hidden">
          <Link
            href={`/track-booking?ticket=${encodeURIComponent(liveBooking.ticketCode)}`}
            className="min-h-[42px] px-4 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#FFB800]" />
            <span>{isTa ? "டிக்கெட் நிலையைக் கண்காணி" : "Track Live Status"}</span>
          </Link>

          {isApprovedOrActive && (
            <>
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="min-h-[42px] px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm animate-scale-in"
              >
                <Download className="w-4 h-4" />
                <span>{isTa ? "ரசீது பதிவிறக்கு" : "Download Receipt"}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="min-h-[42px] px-4 py-2.5 rounded-xl bg-[#1267C5] hover:bg-[#0B2D55] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm animate-scale-in"
              >
                <Share2 className="w-4 h-4" />
                <span>
                  {sharedCopied
                    ? isTa
                      ? "பகிர நகலெடுத்தது!"
                      : "Copied to Share!"
                    : isTa
                    ? "பகிர் (Share)"
                    : "Share Receipt"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isTa ? "அச்சிடு" : "Print"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>{isTa ? "நாள்காட்டி" : "Add to Calendar"}</span>
              </button>
            </>
          )}

          <a
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
          >
            <Navigation className="w-3.5 h-3.5 text-[#1267C5]" />
            <span>{isTa ? "வழி" : "Directions"}</span>
          </a>

          {center?.phone && (
            <a
              href={`tel:${center.phone}`}
              className="min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#16A36A]" />
              <span>{center.phone}</span>
            </a>
          )}

          <button
            type="button"
            onClick={onBookAnother}
            className="min-h-[42px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 ml-auto"
          >
            {isTa ? "+ புதிய முன்பதிவு" : "+ Book Another Slot"}
          </button>
        </div>
      </div>
    </div>
  );
};
