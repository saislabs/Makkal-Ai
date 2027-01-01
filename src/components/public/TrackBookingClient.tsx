"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { CscBooking } from "@/types/csc";
import { Button } from "@/components/ui/Button";
import { BookingQrCode } from "@/components/booking/BookingQrCode";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCheck2,
  MapPin,
  Navigation,
  PhoneCall,
  Printer,
  RefreshCw,
  Search,
  Share2,
  Ticket,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";

type TrackedBooking = CscBooking & {
  privacyMasked?: boolean;
  waitMinutes?: number;
  queuePosition?: number | null;
  aheadCount?: number;
  centerWaitingTotal?: number;
  estimatedWaitMinutes?: number | null;
  centerMeta?: {
    address: string;
    pincode: string;
    phone: string;
    openTime: string;
    closeTime: string;
    mapUrl?: string;
    countersCount: number;
    rating: number;
  } | null;
};

interface RecentTicketItem {
  ticketCode: string;
  serviceTitle_en: string;
  serviceTitle_ta: string;
  centerName: string;
  bookingDate: string;
  timeSlot: string;
}

const RECENT_STORAGE_KEY = "makkal_ai_recent_tickets";

function formatShortTime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatLiveDuration(checkedInAt?: string, nowMs?: number): string {
  if (!checkedInAt || !nowMs) return "00m 00s";
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(checkedInAt).getTime()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

function TrackContent() {
  const { language } = useLanguage();
  const isTa = language === "ta";
  const searchParams = useSearchParams();
  const initialTicket = searchParams.get("ticket") || "";

  const [queryType, setQueryType] = useState<"ticket" | "phone">("ticket");
  const [queryValue, setQueryValue] = useState(initialTicket);
  const [results, setResults] = useState<TrackedBooking[]>([]);
  const [recentTickets, setRecentTickets] = useState<RecentTicketItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [copiedTicket, setCopiedTicket] = useState<string>("");
  const [verifiedLast4, setVerifiedLast4] = useState<string>("");
  const [last4Input, setLast4Input] = useState<string>("");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Cancellation modal/inline state
  const [cancelTargetTicket, setCancelTargetTicket] = useState<string | null>(null);
  const [cancelPhoneInput, setCancelPhoneInput] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentTickets(parsed);
      }
    } catch {}
  }, []);

  const persistRecentTickets = React.useCallback((items: TrackedBooking[]) => {
    if (!items.length) return;
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      const existing: RecentTicketItem[] = raw ? JSON.parse(raw) : [];
      const newEntries: RecentTicketItem[] = items.map((b) => ({
        ticketCode: b.ticketCode,
        serviceTitle_en: b.serviceTitle_en,
        serviceTitle_ta: b.serviceTitle_ta,
        centerName: b.centerName,
        bookingDate: b.bookingDate,
        timeSlot: b.timeSlot,
      }));
      const seen = new Set<string>();
      const merged: RecentTicketItem[] = [];
      for (const entry of [...newEntries, ...(Array.isArray(existing) ? existing : [])]) {
        if (entry?.ticketCode && !seen.has(entry.ticketCode)) {
          seen.add(entry.ticketCode);
          merged.push(entry);
        }
        if (merged.length >= 5) break;
      }
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(merged));
      setRecentTickets(merged);
    } catch {}
  }, []);

  const runSearch = React.useCallback(
    async (
      type: "ticket" | "phone",
      val: string,
      opts?: { silent?: boolean; last4?: string }
    ) => {
      const trimmed = val.trim();
      if (!trimmed) return;
      if (!opts?.silent) {
        setLoading(true);
        setErrorMsg("");
        setCancelFeedback("");
        setSearched(true);
      }
      try {
        const last4ToSend = (opts?.last4 ?? verifiedLast4).replace(/\D/g, "").slice(0, 4);
        const param =
          type === "ticket"
            ? `ticket=${encodeURIComponent(trimmed)}${
                last4ToSend.length === 4 ? `&last4=${encodeURIComponent(last4ToSend)}` : ""
              }`
            : `phone=${encodeURIComponent(trimmed)}`;
        const res = await fetch(`/api/public/bookings?${param}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json?.success) {
          if (!opts?.silent) {
            setErrorMsg(
              json?.message ||
                (isTa ? "முன்பதிவைச் சரிபார்க்க முடியவில்லை." : "Could not look up booking.")
            );
            setResults([]);
          }
          return;
        }
        const list: TrackedBooking[] = Array.isArray(json.data) ? json.data : [];
        setResults(list);
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        );
        if (list.length > 0 && type === "ticket") {
          persistRecentTickets(list);
          try {
            const url = new URL(window.location.href);
            url.searchParams.set("ticket", list[0].ticketCode);
            window.history.replaceState({}, "", url.toString());
          } catch {}
        }
      } catch {
        if (!opts?.silent) {
          setErrorMsg(isTa ? "இணையப் பிழை. மீண்டும் முயற்சிக்கவும்." : "Network error while checking status.");
        }
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [isTa, persistRecentTickets, verifiedLast4]
  );

  useEffect(() => {
    if (initialTicket) {
      setQueryType("ticket");
      setQueryValue(initialTicket);
      runSearch("ticket", initialTicket);
    }
  }, [initialTicket, runSearch]);

  const hasActiveTracking = useMemo(
    () =>
      results.some(
        (b) =>
          b.status === "pending_approval" ||
          b.status === "approved" ||
          b.status === "checked_in" ||
          b.status === "in_progress"
      ),
    [results]
  );

  useEffect(() => {
    if (!hasActiveTracking) return;
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [hasActiveTracking]);

  useEffect(() => {
    if (!autoRefresh || !hasActiveTracking || !queryValue.trim()) return;
    const timer = setInterval(() => {
      runSearch(queryType, queryValue, { silent: true });
    }, 15_000);
    return () => clearInterval(timer);
  }, [autoRefresh, hasActiveTracking, queryType, queryValue, runSearch]);

  const handleCitizenCancel = async (e: React.FormEvent, ticketCode: string) => {
    e.preventDefault();
    setCancelBusy(true);
    setCancelFeedback("");
    try {
      const res = await fetch("/api/public/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketCode,
          customerPhone: cancelPhoneInput,
          reason: cancelReason || "Cancelled by citizen.",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setCancelFeedback(json?.message || "Could not verify mobile number to cancel booking.");
        return;
      }
      setCancelTargetTicket(null);
      setCancelPhoneInput("");
      setCancelReason("");
      runSearch(queryType, queryValue);
    } finally {
      setCancelBusy(false);
    }
  };

  const handleCopyTicket = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedTicket(code);
    setTimeout(() => setCopiedTicket(""), 2000);
  };

  const clearRecentTickets = () => {
    try {
      localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {}
    setRecentTickets([]);
  };

  const statusMeta = (status: CscBooking["status"]) => {
    switch (status) {
      case "pending_approval":
        return {
          label: isTa ? "CSC ஒப்புதல் நிலுவை" : "Pending CSC Approval",
          badge: "bg-[#FFF8E6] text-amber-900 border-[#E8A317]",
          stepIndex: 0,
          icon: <Clock className="w-4 h-4 text-[#E8A317]" />,
        };
      case "approved":
        return {
          label: isTa ? "உறுதிப்படுத்தப்பட்டது" : "Confirmed",
          badge: "bg-[#EAF3FF] text-[#0B2D55] border-[#1267C5]",
          stepIndex: 1,
          icon: <CheckCircle2 className="w-4 h-4 text-[#1267C5]" />,
        };
      case "checked_in":
        return {
          label: isTa ? "நேரடி வரிசையில் உள்ளார்" : "Checked-In (In Queue)",
          badge: "bg-purple-100 text-purple-900 border-purple-300",
          stepIndex: 2,
          icon: <Users className="w-4 h-4 text-purple-600" />,
        };
      case "in_progress":
        return {
          label: isTa ? "கவுண்டரில் சேவை நடைபெறுகிறது" : "In Service at Counter",
          badge: "bg-indigo-100 text-indigo-900 border-indigo-300",
          stepIndex: 3,
          icon: <CheckCircle2 className="w-4 h-4 text-indigo-600" />,
        };
      case "completed":
        return {
          label: isTa ? "நிறைவடைந்தது" : "Completed",
          badge: "bg-emerald-100 text-emerald-900 border-[#16A36A]",
          stepIndex: 4,
          icon: <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />,
        };
      case "rejected":
        return {
          label: isTa ? "நிராகரிக்கப்பட்டது" : "Rejected",
          badge: "bg-rose-100 text-rose-900 border-[#DC4545]",
          stepIndex: -1,
          icon: <XCircle className="w-4 h-4 text-[#DC4545]" />,
        };
      case "cancelled":
        return {
          label: isTa ? "ரத்து செய்யப்பட்டது" : "Cancelled",
          badge: "bg-slate-200 text-slate-800 border-slate-400",
          stepIndex: -1,
          icon: <XCircle className="w-4 h-4 text-slate-600" />,
        };
      case "no_show":
        return {
          label: isTa ? "காலாவதியானது (No-Show)" : "Expired / No-Show",
          badge: "bg-slate-200 text-slate-800 border-slate-400",
          stepIndex: -1,
          icon: <AlertCircle className="w-4 h-4 text-slate-600" />,
        };
      default:
        return {
          label: status,
          badge: "bg-slate-100 text-slate-800 border-slate-300",
          stepIndex: 0,
          icon: <AlertCircle className="w-4 h-4 text-slate-600" />,
        };
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
      <Header />

      {/* Navy Hero Header */}
      <section className="bg-[#0B2D55] text-white py-10 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#FFB800] text-xs font-bold uppercase tracking-wider">
            <Ticket className="w-3.5 h-3.5" />
            <span>{isTa ? "நேரடி CSC டிக்கெட் கண்காணிப்பு" : "MAKKAL AI • Booking Tracker"}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {isTa ? "CSC முன்பதிவு & நேரடி காத்திருப்பு நிலை" : "Track CSC Appointment & Live Queue"}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl mx-auto">
            {isTa
              ? "உங்கள் டிக்கெட் எண் (TKT-TN-...) அல்லது மொபைல் எண்ணை உள்ளிட்டு CSC ஒப்புதல், வரிசை எண், QR பாஸ் மற்றும் நேரடி காத்திருப்பு நேரத்தை உடனே அறியலாம்."
              : "Check live approval status, queue rank, elapsed wait timer, QR verification pass, or cancel an upcoming slot."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-8 sm:py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Search Card */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(queryType, queryValue);
            }}
            className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 print:hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQueryType("ticket");
                    setQueryValue("");
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    queryType === "ticket"
                      ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isTa ? "டிக்கெட் எண் (TKT-TN-...)" : "Booking ID (TKT-TN-...)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQueryType("phone");
                    setQueryValue("");
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    queryType === "phone"
                      ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isTa ? "மொபைல் எண்" : "Mobile Number"}
                </button>
              </div>

              {hasActiveTracking && (
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAutoRefresh((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold border transition-colors ${
                      autoRefresh
                        ? "bg-emerald-50 text-[#16A36A] border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        autoRefresh ? "bg-[#16A36A] animate-pulse" : "bg-slate-400"
                      }`}
                    />
                    <span>
                      {autoRefresh
                        ? isTa
                          ? "நேரடி புதுப்பிப்பு: ON"
                          : "Auto-Refresh: ON (15s)"
                        : "Auto-Refresh: OFF"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runSearch(queryType, queryValue)}
                    aria-label="Refresh status"
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#1267C5]" : ""}`} />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={queryValue}
                  onChange={(e) => setQueryValue(e.target.value)}
                  placeholder={
                    queryType === "ticket"
                      ? "e.g. TKT-TN-XXXXXX"
                      : isTa
                      ? "10 இலக்க மொபைல் எண்"
                      : "Enter 10-digit mobile number"
                  }
                  className="w-full min-h-[50px] sm:min-h-[52px] pl-12 pr-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 focus:border-[#0066CC]"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full sm:w-auto px-6 shrink-0 bg-[#0066CC] hover:bg-[#0052A3]">
                {loading
                  ? isTa
                    ? "சரிபார்க்கிறது..."
                    : "Checking..."
                  : isTa
                  ? "நிலையைப் பார்க்க"
                  : "Track Status"}
              </Button>
            </div>

            {recentTickets.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-bold text-[#172B4D]">
                    {isTa ? "உங்கள் சமீபத்திய டிக்கெட்டுகள்:" : "My Recent Bookings on This Device:"}
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentTickets}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-[#DC4545]"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isTa ? "அழிக்க" : "Clear"}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentTickets.map((item) => (
                    <button
                      key={item.ticketCode}
                      type="button"
                      onClick={() => {
                        setQueryType("ticket");
                        setQueryValue(item.ticketCode);
                        runSearch("ticket", item.ticketCode);
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-left text-[11px] transition-all flex items-center gap-2 ${
                        queryValue.trim().toUpperCase() === item.ticketCode.toUpperCase()
                          ? "bg-[#EAF3FF] border-[#1267C5] text-[#0B2D55] font-bold"
                          : "bg-slate-50 border-slate-200 hover:border-[#008CFF] text-slate-700"
                      }`}
                    >
                      <Ticket className="w-3.5 h-3.5 text-[#1267C5] shrink-0" />
                      <span>
                        <strong className="font-extrabold">{item.ticketCode}</strong> •{" "}
                        {isTa ? item.serviceTitle_ta : item.serviceTitle_en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {isTa
                  ? "உங்கள் CSC முன்பதிவு ரசீதில் உள்ள டிக்கெட் எண் அல்லது பதிவு செய்த மொபைல் எண்ணை உள்ளிடவும்."
                  : "Enter the booking reference ID from your receipt or your 10-digit registered mobile number."}
              </span>
              {lastSyncedAt && (
                <span className="text-[11px] text-slate-400">
                  {isTa ? `புதுப்பிப்பு: ${lastSyncedAt}` : `Synced: ${lastSyncedAt}`}
                </span>
              )}
            </div>
          </form>

          {errorMsg && (
            <div role="alert" className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#DC4545] text-xs font-semibold text-[#DC4545]">
              {errorMsg}
            </div>
          )}

          {searched && !loading && results.length === 0 && !errorMsg && (
            <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-3 shadow-sm">
              <Ticket className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="font-extrabold text-[#172B4D]">
                {isTa
                  ? "இந்த டிக்கெட் / மொபைல் எண்ணிற்கு முன்பதிவு எதுவும் இல்லை."
                  : "No bookings found for that Booking ID or Mobile Number."}
              </div>
              <Link
                href="/book"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2D55] text-white text-xs font-extrabold"
              >
                <CalendarCheck2 className="w-4 h-4 text-[#FFB800]" />
                <span>{isTa ? "புதிய CSC ஸ்லாட் முன்பதிவு செய்க" : "Book a New Appointment"}</span>
              </Link>
            </div>
          )}

          {/* Tracked Results */}
          <div className="space-y-5">
            {results.map((b) => {
              const meta = statusMeta(b.status);
              const isInactive =
                b.status === "rejected" || b.status === "cancelled" || b.status === "no_show";
              const canCitizenCancel =
                b.status === "pending_approval" || b.status === "approved";

              const steps = [
                { key: "requested", label: isTa ? "கோரிக்கை" : "Requested", time: formatShortTime(b.createdAt) },
                { key: "approved", label: isTa ? "உறுதி" : "Confirmed", time: formatShortTime(b.approvedAt) },
                { key: "checked_in", label: isTa ? "வரிசை" : "In Queue", time: formatShortTime(b.checkedInAt) },
                { key: "in_progress", label: isTa ? "கவுண்டர்" : "At Desk", time: formatShortTime(b.serviceStartedAt) },
                { key: "completed", label: isTa ? "நிறைவு" : "Completed", time: formatShortTime(b.completedAt) },
              ];

              const mapDestination = b.centerMeta
                ? b.centerMeta.mapUrl ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${b.centerName} ${b.centerMeta.address} ${b.district} ${b.centerMeta.pincode}`
                  )}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${b.centerName} ${b.district}`
                  )}`;

              const qrValue = `/track-booking?ticket=${encodeURIComponent(
                b.ticketCode
              )}&v=${encodeURIComponent(b.qrToken || b.id.slice(-8))}`;

              return (
                <article
                  key={b.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <div className="bg-[#0B2D55] text-white px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold tracking-wide text-[#FFB800]">
                          {b.ticketCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTicket(b.ticketCode)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white print:hidden"
                        >
                          {copiedTicket === b.ticketCode ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-300" />
                              <span>{isTa ? "நகலெடுத்தது" : "Copied"}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{isTa ? "நகலெடு" : "Copy"}</span>
                            </>
                          )}
                        </button>
                      </div>
                      <h2 className="text-base sm:text-xl font-extrabold leading-snug">
                        {isTa ? b.serviceTitle_ta : b.serviceTitle_en}
                      </h2>
                      <p className="text-xs text-blue-100/90 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#FFB800] shrink-0" />
                        <span>
                          {b.centerName} • {b.district}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`px-3.5 py-1.5 rounded-full border text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 ${meta.badge}`}
                    >
                      {meta.icon}
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    {(b.status === "checked_in" || b.status === "in_progress") && (
                      <div className="rounded-2xl bg-[#EAF3FF] border border-[#1267C5]/25 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#0B2D55] text-[#FFB800] flex items-center justify-center font-black text-base shrink-0">
                            {b.queuePosition ? `#${b.queuePosition}` : "•"}
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase text-[#1267C5]">
                              {isTa ? "வரிசை நிலை" : "Queue Position"}
                            </div>
                            <div className="text-sm font-extrabold text-[#172B4D]">
                              {b.status === "in_progress"
                                ? isTa
                                  ? "உங்கள் முறை இப்போது!"
                                  : "Your Turn Now!"
                                : isTa
                                ? `${b.aheadCount ?? 0} பேர் முன்னால்`
                                : `${b.aheadCount ?? 0} ahead`}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 text-[#1267C5] flex items-center justify-center shrink-0">
                            <Clock className="w-5 h-5 animate-pulse" />
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase text-[#1267C5]">
                              {isTa ? "நேரடி காத்திருப்பு" : "Wait Elapsed"}
                            </div>
                            <div className="text-sm font-extrabold text-[#0B2D55] tabular-nums">
                              {formatLiveDuration(b.checkedInAt, nowMs)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 text-[#16A36A] flex items-center justify-center shrink-0 font-extrabold text-xs">
                            ~{b.estimatedWaitMinutes ?? 0}m
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase text-[#1267C5]">
                              {isTa ? "கணிக்கப்பட்ட அழைப்பு" : "Est. Counter Call"}
                            </div>
                            <div className="text-sm font-extrabold text-[#172B4D]">
                              {b.status === "in_progress"
                                ? `Desk ${b.seatLabel}`
                                : `~${b.estimatedWaitMinutes ?? 5} mins`}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Timeline OR Rejection/Cancellation Card */}
                    {!isInactive ? (
                      <div className="flex flex-col md:flex-row items-center gap-5">
                        <div className="flex-1 w-full space-y-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {isTa ? "டிக்கெட் முன்னேற்ற நிலை" : "Appointment Timeline"}
                          </div>
                          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                            {steps.map((st, idx) => {
                              const done = meta.stepIndex >= idx;
                              const isCurrent = meta.stepIndex === idx;
                              return (
                                <div key={st.key} className="flex flex-col items-center text-center gap-1.5">
                                  <div className="w-full flex items-center">
                                    <div
                                      className={`h-1 flex-1 rounded-l-full ${
                                        idx === 0 ? "bg-transparent" : done ? "bg-[#16A36A]" : "bg-slate-200"
                                      }`}
                                    />
                                    <div
                                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold border-2 shrink-0 ${
                                        done
                                          ? isCurrent
                                            ? "bg-[#0B2D55] text-[#FFB800] border-[#0B2D55] ring-4 ring-blue-100"
                                            : "bg-[#16A36A] text-white border-[#16A36A]"
                                          : "bg-white text-slate-400 border-slate-200"
                                      }`}
                                    >
                                      {done && !isCurrent ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                                    </div>
                                    <div
                                      className={`h-1 flex-1 rounded-r-full ${
                                        idx === steps.length - 1
                                          ? "bg-transparent"
                                          : meta.stepIndex > idx
                                          ? "bg-[#16A36A]"
                                          : "bg-slate-200"
                                      }`}
                                    />
                                  </div>
                                  <div className={`text-[10px] sm:text-xs font-bold ${done ? "text-[#172B4D]" : "text-slate-400"}`}>
                                    {st.label}
                                  </div>
                                  {st.time && <div className="text-[10px] text-slate-500">{st.time}</div>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        <div className="shrink-0">
                          <BookingQrCode value={qrValue} size={96} />
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#DC4545]/40 space-y-2 text-xs text-rose-900">
                        <div className="font-extrabold flex items-center gap-1.5">
                          <XCircle className="w-4 h-4 text-[#DC4545]" />
                          <span>
                            {b.status === "cancelled"
                              ? isTa
                                ? "இந்த முன்பதிவு ரத்து செய்யப்பட்டது"
                                : "This appointment was cancelled"
                              : isTa
                              ? "இந்த முன்பதிவு தொடரவில்லை"
                              : "This appointment could not proceed"}
                          </span>
                        </div>
                        {(b.rejectionReason || b.cancellationReason) && (
                          <p>
                            <strong>{isTa ? "காரணம்:" : "Reason:"}</strong>{" "}
                            {b.rejectionReason || b.cancellationReason}
                          </p>
                        )}
                        <Link
                          href="/book"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2D55] text-white font-bold"
                        >
                          <CalendarCheck2 className="w-3.5 h-3.5 text-[#FFB800]" />
                          <span>{isTa ? "புதிய CSC ஸ்லாட் முன்பதிவு" : "Book Another Slot"}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}

                    {/* Slot Info Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
                        <div className="text-slate-500">{isTa ? "தேதி & நேரம்" : "Date & Slot"}</div>
                        <div className="font-bold text-[#172B4D] mt-0.5">
                          {b.bookingDate} • {b.timeSlot}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
                        <div className="text-slate-500">{isTa ? "கவுண்டர் / வகை" : "Desk / Mode"}</div>
                        <div className="font-bold text-[#1267C5] mt-0.5">
                          {b.seatLabel} • {b.mode.toUpperCase()}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
                        <div className="text-slate-500">{isTa ? "குடிமகன்" : "Citizen"}</div>
                        <div className="font-bold text-[#172B4D] mt-0.5">
                          {b.customerName} ({b.customerPhone})
                        </div>
                        {b.privacyMasked && (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <input
                              type="tel"
                              maxLength={4}
                              value={last4Input}
                              onChange={(e) => setLast4Input(e.target.value.replace(/\D/g, ""))}
                              placeholder={isTa ? "கடைசி 4 எண்" : "Last 4 digits"}
                              className="w-24 h-7 px-2 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (last4Input.length === 4) {
                                  setVerifiedLast4(last4Input);
                                  runSearch("ticket", b.ticketCode, { last4: last4Input });
                                }
                              }}
                              className="px-2 h-7 rounded-lg bg-[#0B2D55] text-white text-[10px] font-bold"
                            >
                              {isTa ? "உறுதி செய்" : "Unlock"}
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200">
                        <div className="text-slate-500">{isTa ? "மைய நேரம்" : "Centre Hours"}</div>
                        <div className="font-bold text-[#172B4D] mt-0.5">
                          {b.centerMeta ? `${b.centerMeta.openTime} – ${b.centerMeta.closeTime}` : "09:30 AM – 06:30 PM"}
                        </div>
                      </div>
                    </div>

                    {/* Citizen Self-Cancel Form (Verified by Registered Mobile) */}
                    {canCitizenCancel && cancelTargetTicket === b.ticketCode && (
                      <form
                        onSubmit={(e) => handleCitizenCancel(e, b.ticketCode)}
                        className="p-4 rounded-2xl bg-[#FFF8E6] border border-[#E8A317] space-y-3 text-xs"
                      >
                        <div className="font-extrabold text-[#0B2D55]">
                          {isTa
                            ? "முன்பதிவை ரத்து செய்ய பதிவு செய்த 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்:"
                            : "Verify Registered 10-Digit Mobile Number to Cancel:"}
                        </div>
                        {cancelFeedback && (
                          <div className="text-[#DC4545] font-bold">{cancelFeedback}</div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <input
                            type="tel"
                            required
                            pattern="[6-9][0-9]{9}"
                            value={cancelPhoneInput}
                            onChange={(e) => setCancelPhoneInput(e.target.value.replace(/\D/g, ""))}
                            placeholder="10-digit registered mobile"
                            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-amber-300 bg-white text-base text-[#172B4D]"
                          />
                          <input
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder={isTa ? "காரணம் (விருப்பம்)" : "Reason (optional)"}
                            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-amber-300 bg-white text-base text-[#172B4D]"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="submit"
                            disabled={cancelBusy}
                            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#DC4545] hover:bg-rose-700 text-white text-sm font-bold"
                          >
                            {cancelBusy ? "Cancelling..." : isTa ? "ரத்து உறுதி" : "Confirm Cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCancelTargetTicket(null)}
                            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-700"
                          >
                            {isTa ? "மூடு" : "Close"}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Center Actions */}
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      {b.centerMeta && (
                        <p className="text-slate-600 text-[11px]">
                          <strong className="text-[#172B4D]">{isTa ? "முகவரி:" : "Address:"}</strong>{" "}
                          {b.centerMeta.address}, {b.district} – {b.centerMeta.pincode}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                        <a
                          href={mapDestination}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#172B4D] font-bold inline-flex items-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#1267C5]" />
                          <span>{isTa ? "வழி" : "Directions"}</span>
                        </a>
                        {b.centerMeta?.phone && (
                          <a
                            href={`tel:${b.centerMeta.phone}`}
                            className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#172B4D] font-bold inline-flex items-center gap-1.5"
                          >
                            <PhoneCall className="w-3.5 h-3.5 text-[#16A36A]" />
                            <span>{isTa ? "அழை" : "Call"}</span>
                          </a>
                        )}
                        {b.serviceSlug && (
                          <Link
                            href={`/services/${b.serviceSlug}`}
                            className="px-3 py-2 rounded-xl bg-[#EAF3FF] hover:bg-blue-100 text-[#1267C5] font-bold inline-flex items-center gap-1.5"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>{isTa ? "ஆவணங்கள்" : "Docs"}</span>
                          </Link>
                        )}
                        {canCitizenCancel && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTargetTicket(b.ticketCode);
                              setCancelFeedback("");
                            }}
                            className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#DC4545] font-bold"
                          >
                            {isTa ? "ரத்து செய்" : "Cancel"}
                          </button>
                        )}
                        {(b.status === "approved" ||
                          b.status === "checked_in" ||
                          b.status === "in_progress" ||
                          b.status === "completed") && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const html = `<!doctype html><html><head><meta charset="utf-8"><title>MAKKAL AI Receipt ${b.ticketCode}</title></head><body style="font-family:Inter,Arial,sans-serif;padding:24px"><div style="max-width:580px;margin:0 auto;border:2px solid #16A36A;border-radius:16px;padding:20px"><h2>MAKKAL AI • Approved CSC Receipt</h2><p><strong>Ticket:</strong> ${b.ticketCode}</p><p><strong>Citizen:</strong> ${b.customerName} (${b.customerPhone})</p><p><strong>Service:</strong> ${b.serviceTitle_en}</p><p><strong>Centre:</strong> ${b.centerName} (${b.district})</p><p><strong>Date & Desk:</strong> ${b.bookingDate} • ${b.timeSlot} • Desk ${b.seatLabel}</p></div></body></html>`;
                                const blob = new Blob([html], { type: "text/html;charset=utf-8" });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `MAKKAL-AI-Receipt-${b.ticketCode}.html`;
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                              className="px-3 py-2 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{isTa ? "ரசீது" : "Receipt"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const txt = `MAKKAL AI Approved CSC Booking ${b.ticketCode} • ${b.serviceTitle_en} • ${b.bookingDate} ${b.timeSlot} (${b.seatLabel}) – ${b.centerName}`;
                                if (navigator.share) {
                                  try {
                                    await navigator.share({ title: "MAKKAL AI Receipt", text: txt });
                                    return;
                                  } catch {}
                                }
                                handleCopyTicket(txt);
                              }}
                              className="px-3 py-2 rounded-xl bg-[#1267C5] hover:bg-[#0B2D55] text-white font-bold inline-flex items-center gap-1.5"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>{isTa ? "பகிர்" : "Share"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="px-3 py-2 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white font-bold inline-flex items-center gap-1.5"
                            >
                              <Printer className="w-3.5 h-3.5 text-[#FFB800]" />
                              <span>{isTa ? "அச்சிடு" : "Print"}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export function TrackBookingClient() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F3F6FA]" />}>
      <TrackContent />
    </Suspense>
  );
}
