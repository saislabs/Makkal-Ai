"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CscBooking, PublicCscCenter } from "@/types/csc";
import { GovernmentService } from "@/types/service";
import { BookingQrCode } from "./BookingQrCode";
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Navigation,
  PhoneCall,
  Printer,
  Share2,
  Ticket,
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
  const [copied, setCopied] = useState(false);

  const qrPayload = `/track-booking?ticket=${encodeURIComponent(booking.ticketCode)}&v=${encodeURIComponent(
    booking.qrToken || booking.id.slice(-8)
  )}`;

  const mapHref = center
    ? center.mapUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${center.centerName} ${center.address} ${center.district} ${center.pincode}`
      )}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${booking.centerName} ${booking.district}`
      )}`;

  const handleDownloadIcs = () => {
    const { start, end } = toIcsTimestamp(booking.bookingDate, booking.timeSlot);
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MAKKAL AI//Smart CSC Booking//EN",
      "BEGIN:VEVENT",
      `UID:${booking.ticketCode}@makkal.ai`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:CSC Appointment - ${booking.serviceTitle_en} (${booking.ticketCode})`,
      `LOCATION:${booking.centerName}, ${center?.address || booking.district}`,
      `DESCRIPTION:Desk ${booking.seatLabel} | Booking ID ${booking.ticketCode}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MAKKAL-AI-${booking.ticketCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReceipt = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>MAKKAL AI Receipt ${booking.ticketCode}</title>
    <style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#172B4D;background:#F3F6FA}
    .card{max-width:640px;margin:0 auto;background:#fff;border:2px solid #1267C5;border-radius:16px;padding:24px}
    h1{color:#0B2D55;margin:0 0 8px} .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}
    .box{background:#F3F6FA;padding:10px;border-radius:8px;font-size:13px}</style></head>
    <body><div class="card"><h1>MAKKAL AI • CSC Appointment Pass</h1>
    <p><strong>Booking ID:</strong> ${booking.ticketCode} | <strong>Status:</strong> ${booking.status}</p>
    <div class="meta">
      <div class="box"><strong>Citizen:</strong><br>${booking.customerName}</div>
      <div class="box"><strong>Service:</strong><br>${booking.serviceTitle_en}</div>
      <div class="box"><strong>CSC Centre:</strong><br>${booking.centerName}<br>${center?.address || ""} (${booking.district})</div>
      <div class="box"><strong>Date, Time & Desk:</strong><br>${booking.bookingDate} • ${booking.timeSlot} • Desk ${booking.seatLabel}</div>
    </div>
    <p style="margin-top:16px;font-size:12px">Carry original required documents 10 minutes before your slot time. Track live status at /track-booking.</p>
    </div></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MAKKAL-AI-Receipt-${booking.ticketCode}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const shareText = `MAKKAL AI CSC Booking ${booking.ticketCode} • ${booking.serviceTitle_en} on ${booking.bookingDate} at ${booking.timeSlot} (Desk ${booking.seatLabel}) – ${booking.centerName}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "MAKKAL AI Appointment", text: shareText });
        return;
      } catch {}
    }
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const docs = service?.required_documents || [];

  return (
    <div className="bg-white rounded-3xl border-2 border-[#16A36A] shadow-xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0B2D55] to-[#1267C5] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Ticket className="w-6 h-6 text-[#FFB800]" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider font-bold text-emerald-300">
              {isTa ? "MAKKAL AI • அப்பாயின்ட்மென்ட் பதிவு செய்யப்பட்டது" : "MAKKAL AI • Booking Submitted"}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="text-xl sm:text-2xl font-extrabold">{booking.ticketCode}</h2>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(booking.ticketCode).catch(() => {});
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

        <span className="px-3.5 py-1.5 rounded-full bg-[#E8A317] text-[#0B2D55] text-xs font-extrabold self-start sm:self-center">
          {booking.status === "approved"
            ? isTa
              ? "உறுதிப்படுத்தப்பட்டது"
              : "Confirmed"
            : isTa
            ? "CSC ஒப்புதல் நிலுவை"
            : "Pending CSC Approval"}
        </span>
      </div>

      {/* Body with QR Code & Details */}
      <div className="p-6 space-y-5">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <BookingQrCode value={qrPayload} size={136} />
            <span className="text-[10px] font-bold text-slate-500">
              {isTa ? "சரிபார்ப்பு QR குறியீடு" : "Scan to Verify Ticket"}
            </span>
          </div>

          <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
              <div className="text-slate-500">{isTa ? "குடிமகன்" : "Citizen"}</div>
              <div className="font-extrabold text-[#172B4D] mt-0.5">{booking.customerName}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
              <div className="text-slate-500">{isTa ? "சேவை" : "Service"}</div>
              <div className="font-extrabold text-[#172B4D] mt-0.5">
                {isTa ? booking.serviceTitle_ta : booking.serviceTitle_en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
              <div className="text-slate-500">{isTa ? "தேதி & நேரம்" : "Date & Time"}</div>
              <div className="font-extrabold text-[#0B2D55] mt-0.5">
                {booking.bookingDate} • {booking.timeSlot}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#EAF3FF] border border-[#1267C5]/30">
              <div className="text-slate-500">{isTa ? "கவுண்டர் எண்" : "Reserved Desk"}</div>
              <div className="font-extrabold text-[#1267C5] text-sm mt-0.5">
                {booking.seatLabel} (ONLINE)
              </div>
            </div>
            <div className="sm:col-span-2 p-3 rounded-xl bg-[#F3F6FA] border border-slate-200 space-y-1">
              <div className="font-extrabold text-[#172B4D]">{booking.centerName}</div>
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
                {isTa
                  ? "மையத்திற்கு எடுத்துச் செல்ல வேண்டிய ஆவணங்கள்:"
                  : "Original Documents to Bring:"}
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

        {/* Booking Instructions */}
        <p className="text-xs text-slate-600 bg-[#EAF3FF] border border-[#1267C5]/20 p-3.5 rounded-2xl">
          {isTa
            ? "அறிவுறுத்தல்: உங்கள் ஸ்லாட் நேரத்திற்கு 10 நிமிடம் முன்னதாக CSC மையத்திற்குச் சென்று QR குறியீடு அல்லது டிக்கெட் எண்ணைக் காட்டவும். முன்பதிவு இலவசம்; அரசு சேவைக் கட்டணங்கள் மட்டுமே பொருந்தும்."
            : "Instructions: Arrive 10 minutes before your slot and show this Booking ID or QR code at your assigned desk. MAKKAL AI slot booking is free; applicable statutory service charges apply at the centre."}
        </p>

        {/* Action Toolbar */}
        <div className="flex flex-wrap gap-2.5 pt-2 print:hidden">
          <Link
            href={`/track-booking?ticket=${encodeURIComponent(booking.ticketCode)}`}
            className="px-4 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#FFB800]" />
            <span>{isTa ? "என் முன்பதிவு நிலை" : "View My Bookings"}</span>
          </Link>
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#1267C5]" />
            <span>{isTa ? "ரசீது பதிவிறக்கு" : "Download Receipt"}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? "அச்சிடு" : "Print"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-[#16A36A]" />
            <span>{isTa ? "நாள்காட்டியில் சேர்" : "Add to Calendar"}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{isTa ? "பகிர்" : "Share"}</span>
          </button>
          <a
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
          >
            <Navigation className="w-3.5 h-3.5 text-[#1267C5]" />
            <span>{isTa ? "வழி" : "Get Directions"}</span>
          </a>
          {center?.phone && (
            <a
              href={`tel:${center.phone}`}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#172B4D] inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#16A36A]" />
              <span>{isTa ? "மையத்தை அழை" : "Call CSC"}</span>
            </a>
          )}
          <button
            type="button"
            onClick={onBookAnother}
            className="px-3.5 py-2.5 rounded-xl bg-[#EAF3FF] hover:bg-blue-100 text-[#0B2D55] text-xs font-extrabold"
          >
            {isTa ? "+ புதிய முன்பதிவு" : "+ Book Another"}
          </button>
        </div>
      </div>
    </div>
  );
};
