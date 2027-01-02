"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  BookingMode,
  CscBooking,
  DateAvailabilitySummary,
  InAppNotification,
  PublicCscCenter,
} from "@/types/csc";
import { GovernmentService } from "@/types/service";
import { SERVICES_DATA } from "@/lib/data/services";
import { getNowIST } from "@/lib/utils/slot-timing";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import { CentreFinderStep } from "@/components/booking/CentreFinderStep";
import { DateAndDeskStep } from "@/components/booking/DateAndDeskStep";
import { CitizenDetailsStep } from "@/components/booking/CitizenDetailsStep";
import { BookingReviewStep } from "@/components/booking/BookingReviewStep";
import { BookingSuccessScreen } from "@/components/booking/BookingSuccessScreen";
import { BookingNotificationBar } from "@/components/booking/BookingNotificationBar";
import {
  Building2,
  CalendarCheck2,
  Check,
  Clock,
  FileCheck2,
  IndianRupee,
  Lock,
  ShieldCheck,
} from "lucide-react";

function getOrCreateHoldToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.sessionStorage.getItem("makkal_slot_hold_token");
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `hold-${crypto.randomUUID()}`
        : `hold-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem("makkal_slot_hold_token", generated);
    return generated;
  } catch {
    return `hold-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function todayDateStr(): string {
  return getNowIST().dateStr;
}

function formatSec(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface CscSlotBookingWidgetProps {
  initialService?: GovernmentService;
  initialServices?: GovernmentService[];
  initialCenters?: PublicCscCenter[];
  initialDistrict?: string;
  initialCenterId?: string;
  compact?: boolean;
  onBookingCreated?: (booking: CscBooking) => void;
}

export const CscSlotBookingWidget: React.FC<CscSlotBookingWidgetProps> = ({
  initialService,
  initialServices,
  initialCenters,
  initialDistrict,
  initialCenterId,
  compact = false,
  onBookingCreated,
}) => {
  const { language } = useLanguage();
  const isTa = language === "ta";
  const mode: BookingMode = "online";

  const hasPreloadedCenters = Array.isArray(initialCenters);
  const hasPreloadedServices = Array.isArray(initialServices);

  // Wizard starts directly at Step 2 (CSC Centre selection) — no intermediate Service/Scheme selector page
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 5 | 6>(2);

  const [services, setServices] = useState<GovernmentService[]>(() => {
    if (hasPreloadedServices && initialServices.length > 0) {
      return initialServices.filter((s) => s.status === "published");
    }
    return SERVICES_DATA.filter((s) => s.status === "published");
  });
  const [selectedServiceSlug, setSelectedServiceSlug] = useState<string>(
    initialService?.slug || services[0]?.slug || "income-certificate"
  );
  const [recentServiceSlugs, setRecentServiceSlugs] = useState<string[]>([]);

  const [centers, setCenters] = useState<PublicCscCenter[]>(hasPreloadedCenters ? initialCenters : []);
  const [resolvedDistrict, setResolvedDistrict] = useState<string>(initialDistrict || "all");
  const [selectedCenterId, setSelectedCenterId] = useState<string>(() => {
    if (hasPreloadedCenters && initialCenters.length > 0) {
      if (initialCenterId && initialCenters.some((c) => c.id === initialCenterId)) {
        return initialCenterId;
      }
      if (initialDistrict) {
        const match = initialCenters.find(
          (c) => c.district.toLowerCase() === initialDistrict.toLowerCase()
        );
        if (match) return match.id;
      }
      return initialCenters[0].id;
    }
    return "";
  });
  const [loadingCenters, setLoadingCenters] = useState(!hasPreloadedCenters);

  const [bookingDate, setBookingDate] = useState<string>(todayDateStr);
  const [calendarSummary, setCalendarSummary] = useState<DateAvailabilitySummary[]>([]);
  const [holdToken, setHoldToken] = useState<string>("");
  const [bookedKeys, setBookedKeys] = useState<Set<string>>(new Set());
  const [heldByOthersKeys, setHeldByOthersKeys] = useState<Set<string>>(new Set());
  const [selectedSlot, setSelectedSlot] = useState<{ timeSlot: string; seatLabel: string } | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const holdRequestSeqRef = React.useRef(0);
  const notifiedExpiringRef = React.useRef(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedTicket, setConfirmedTicket] = useState<CscBooking | null>(null);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const widgetRef = React.useRef<HTMLDivElement>(null);
  const prevStepRef = React.useRef<number>(wizardStep);

  useEffect(() => {
    if (prevStepRef.current !== wizardStep) {
      prevStepRef.current = wizardStep;
      if (typeof window !== "undefined" && widgetRef.current) {
        const top = widgetRef.current.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
    }
  }, [wizardStep]);

  const pushNotification = React.useCallback(
    (n: Omit<InAppNotification, "id" | "createdAt">) => {
      const entry: InAppNotification = {
        ...n,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 6));
    },
    []
  );

  // Initialize holdToken, recent services, saved profile & district convenience
  useEffect(() => {
    setHoldToken(getOrCreateHoldToken());
    try {
      const rawRecent = localStorage.getItem("makkal_ai_recent_services");
      if (rawRecent) {
        const parsed = JSON.parse(rawRecent);
        if (Array.isArray(parsed)) setRecentServiceSlugs(parsed);
      }
      const savedProfile = localStorage.getItem("makkal_ai_citizen_profile");
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed?.name) setCustomerName((p) => p || parsed.name);
        if (parsed?.phone) setCustomerPhone((p) => p || parsed.phone);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (initialService?.slug) {
      setSelectedServiceSlug(initialService.slug);
    }
  }, [initialService?.slug]);

  useEffect(() => {
    if (initialService || hasPreloadedServices) return;
    fetch("/api/public/services?pageSize=50")
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data) && j.data.length > 0) {
          setServices(j.data.filter((s: GovernmentService) => s.status === "published"));
        }
      })
      .catch(() => {});
  }, [initialService, hasPreloadedServices]);

  useEffect(() => {
    const params =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const urlCenterId = initialCenterId || params?.get("centerId") || "";
    const urlDistrict = initialDistrict || params?.get("district") || "";

    const applyInitialFilter = (list: PublicCscCenter[]) => {
      if (list.length === 0) return;
      if (urlCenterId) {
        const exact = list.find((c) => c.id === urlCenterId);
        if (exact) {
          setSelectedCenterId(exact.id);
          setResolvedDistrict(exact.district);
          return;
        }
      }
      if (urlDistrict) {
        const matchedDistrictCenter = list.find(
          (c) => c.district.toLowerCase() === urlDistrict.toLowerCase()
        );
        if (matchedDistrictCenter) {
          setResolvedDistrict(matchedDistrictCenter.district);
          setSelectedCenterId(matchedDistrictCenter.id);
          return;
        }
      }
      setSelectedCenterId((prev) => prev || list[0].id);
    };

    if (hasPreloadedCenters) {
      applyInitialFilter(initialCenters || []);
      setLoadingCenters(false);
      return;
    }
    setLoadingCenters(true);
    fetch("/api/public/csc-centers?mode=online", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) {
          setCenters(j.data);
          applyInitialFilter(j.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingCenters(false));
  }, [hasPreloadedCenters, initialCenters, initialCenterId, initialDistrict]);

  const currentService = useMemo(
    () => initialService || services.find((s) => s.slug === selectedServiceSlug) || services[0] || null,
    [initialService, services, selectedServiceSlug]
  );

  const selectedCenter = useMemo(
    () => centers.find((c) => c.id === selectedCenterId) || null,
    [centers, selectedCenterId]
  );

  const refreshCalendarSummary = React.useCallback(() => {
    if (!selectedCenterId) return;
    fetch(`/api/public/bookings?centerId=${encodeURIComponent(selectedCenterId)}&calendar=28`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data?.calendar)) {
          setCalendarSummary(j.data.calendar);
          const firstAvail = (j.data.calendar as DateAvailabilitySummary[]).find(
            (d) => d.status === "available" || d.status === "limited"
          );
          if (firstAvail) {
            setBookingDate((prev) => {
              const cur = (j.data.calendar as DateAvailabilitySummary[]).find((x) => x.date === prev);
              if (!cur || cur.status === "holiday" || cur.status === "full") {
                return firstAvail.date;
              }
              return prev;
            });
          }
        }
      })
      .catch(() => {});
  }, [selectedCenterId]);

  // Load 28-day backend calendar summary whenever selectedCenter changes
  useEffect(() => {
    refreshCalendarSummary();
  }, [refreshCalendarSummary]);

  const refreshBookedSlots = React.useCallback(
    (silent = false) => {
      if (!selectedCenterId || !bookingDate) return;
      if (!silent) setLoadingSlots(true);
      const tokenParam = holdToken ? `&holdToken=${encodeURIComponent(holdToken)}` : "";
      fetch(
        `/api/public/bookings?centerId=${encodeURIComponent(selectedCenterId)}&date=${encodeURIComponent(
          bookingDate
        )}&mode=online${tokenParam}`,
        { cache: "no-store" }
      )
        .then((r) => r.json())
        .then((j) => {
          if (j?.success && j.data) {
            const srvNow = typeof j.data.serverNow === "number" ? j.data.serverNow : Date.now();
            setServerOffsetMs(srvNow - Date.now());
            if (Array.isArray(j.data.bookedKeys)) {
              const nextBooked = new Set<string>(j.data.bookedKeys);
              setBookedKeys(nextBooked);
              setSelectedSlot((prev) => {
                if (prev && nextBooked.has(`${prev.timeSlot}|${prev.seatLabel}|online`)) {
                  setHoldExpiresAt(null);
                  setHoldSecondsLeft(0);
                  return null;
                }
                return prev;
              });
            }
            if (Array.isArray(j.data.heldByOthersKeys)) {
              setHeldByOthersKeys(new Set(j.data.heldByOthersKeys));
            }
            if (j.data.myHold && j.data.myHold.expiresAt > srvNow) {
              setSelectedSlot({
                timeSlot: j.data.myHold.timeSlot,
                seatLabel: j.data.myHold.seatLabel,
              });
              setHoldExpiresAt(j.data.myHold.expiresAt);
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!silent) setLoadingSlots(false);
        });
    },
    [selectedCenterId, bookingDate, holdToken]
  );

  useEffect(() => {
    setSelectedSlot(null);
    setHoldExpiresAt(null);
    setHoldSecondsLeft(0);
    notifiedExpiringRef.current = false;
    refreshBookedSlots(false);
  }, [refreshBookedSlots]);

  // Real-time cross-tab & cross-device sync so approved/walk-in booked slots vanish immediately
  useEffect(() => {
    if (!selectedCenterId || confirmedTicket) return;

    const triggerSilentSync = () => {
      refreshBookedSlots(true);
      refreshCalendarSummary();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") triggerSilentSync();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "makkal_admin_last_sync") triggerSilentSync();
    };
    const onCustomSync = () => triggerSilentSync();

    window.addEventListener("focus", triggerSilentSync);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);
    window.addEventListener("makkal:catalog-updated", onCustomSync);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("makkal-admin-sync");
        bc.onmessage = () => triggerSilentSync();
      } catch {}
    }

    const pollId = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        triggerSilentSync();
      }
    }, 20_000);

    return () => {
      window.removeEventListener("focus", triggerSilentSync);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("makkal:catalog-updated", onCustomSync);
      bc?.close();
      clearInterval(pollId);
    };
  }, [selectedCenterId, confirmedTicket, refreshBookedSlots, refreshCalendarSummary]);

  // Server-authoritative 1-second hold countdown
  useEffect(() => {
    if (!holdExpiresAt) {
      setHoldSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const authoritativeNow = Date.now() + serverOffsetMs;
      const rem = Math.ceil((holdExpiresAt - authoritativeNow) / 1000);
      if (rem <= 0) {
        setHoldExpiresAt(null);
        setHoldSecondsLeft(0);
        setSelectedSlot(null);
        notifiedExpiringRef.current = false;
        setErrorMsg(
          isTa
            ? "உங்கள் 5 நிமிட இருக்கை பிடிப்பு நேரம் முடிந்துவிட்டது. மீண்டும் ஒரு இருக்கையைத் தேர்ந்தெடுக்கவும்."
            : "Your 5-minute temporary slot reservation expired. Please choose an available desk again."
        );
        if (wizardStep > 3) setWizardStep(3);
        refreshBookedSlots();
      } else {
        setHoldSecondsLeft(rem);
        if (rem <= 60 && !notifiedExpiringRef.current) {
          notifiedExpiringRef.current = true;
          pushNotification({
            type: "hold_expiring",
            title_en: "Slot Reservation Expiring Soon",
            title_ta: "இருக்கை நேரம் முடியப் போகிறது",
            message_en: "Less than 1 minute left on your reserved desk. Complete booking soon.",
            message_ta: "உங்கள் ஸ்லாட் நேரம் முடிய 1 நிமிடத்திற்கும் குறைவாக உள்ளது.",
          });
        }
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [holdExpiresAt, serverOffsetMs, isTa, wizardStep, refreshBookedSlots, pushNotification]);

  const handleSelectService = (slug: string) => {
    setSelectedServiceSlug(slug);
    setCheckedDocs({});
    try {
      const updated = [slug, ...recentServiceSlugs.filter((x) => x !== slug)].slice(0, 4);
      setRecentServiceSlugs(updated);
      localStorage.setItem("makkal_ai_recent_services", JSON.stringify(updated));
    } catch {}
  };

  const handleSelectAndHoldSeat = async (timeSlot: string, seatLabel: string) => {
    if (!selectedCenter) return;
    if (selectedSlot?.timeSlot === timeSlot && selectedSlot?.seatLabel === seatLabel) return;

    const token = holdToken || getOrCreateHoldToken();
    if (!holdToken) setHoldToken(token);

    const reqSeq = ++holdRequestSeqRef.current;
    const prevSlot = selectedSlot;
    const prevExpiresAt = holdExpiresAt;

    setErrorMsg("");
    notifiedExpiringRef.current = false;
    setSelectedSlot({ timeSlot, seatLabel });
    setHoldExpiresAt(Date.now() + serverOffsetMs + 5 * 60_000);
    setHoldSecondsLeft(300);

    try {
      const res = await fetch("/api/public/slot-hold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          centerId: selectedCenter.id,
          bookingDate,
          timeSlot,
          seatLabel,
          mode: "online",
          holdToken: token,
        }),
      });
      const json = await res.json();
      if (reqSeq !== holdRequestSeqRef.current) return;

      if (!res.ok || !json?.success) {
        setSelectedSlot(prevSlot);
        setHoldExpiresAt(prevExpiresAt);
        setErrorMsg(json?.message || "Could not reserve this desk. Please select another.");
        refreshBookedSlots();
        return;
      }

      if (typeof json.data?.serverNow === "number") {
        setServerOffsetMs(json.data.serverNow - Date.now());
      }
      if (Array.isArray(json.data?.bookedKeys)) setBookedKeys(new Set(json.data.bookedKeys));
      if (Array.isArray(json.data?.heldByOthersKeys)) {
        setHeldByOthersKeys(new Set(json.data.heldByOthersKeys));
      }
      if (json.data?.hold?.expiresAt) {
        setHoldExpiresAt(json.data.hold.expiresAt);
      }

      pushNotification({
        type: "slot_reserved",
        title_en: `Desk ${seatLabel} Reserved for 5 Mins`,
        title_ta: `இருக்கை ${seatLabel} 5 நிமிடங்கள் பூட்டப்பட்டது`,
        message_en: `${bookingDate} at ${timeSlot} (${selectedCenter.centerName})`,
        message_ta: `${bookingDate} • ${timeSlot} (${selectedCenter.centerName})`,
      });

      // Auto-advance straight to Citizen Details once desk is held
      setWizardStep(5);
    } catch {
      if (reqSeq !== holdRequestSeqRef.current) return;
      setSelectedSlot(prevSlot);
      setHoldExpiresAt(prevExpiresAt);
      setErrorMsg("Network error while holding desk. Please try again.");
    }
  };

  const handleReleaseHold = async () => {
    holdRequestSeqRef.current += 1;
    setSelectedSlot(null);
    setHoldExpiresAt(null);
    setHoldSecondsLeft(0);
    setErrorMsg("");
    notifiedExpiringRef.current = false;

    if (!holdToken) return;
    fetch(`/api/public/slot-hold?holdToken=${encodeURIComponent(holdToken)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const handleConfirmBooking = async () => {
    if (!selectedCenter || !selectedSlot || !currentService) {
      setErrorMsg(
        isTa
          ? "சேவை, CSC மையம் மற்றும் நேரத்தைச் சரிபார்க்கவும்."
          : "Please complete Service, CSC Centre, and Desk selection."
      );
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    try {
      const mandatoryDocs = (currentService.required_documents || []).filter((d) => d.mandatory);
      const docsReadyChecked =
        mandatoryDocs.length === 0 || mandatoryDocs.every((d) => Boolean(checkedDocs[d.id]));

      const res = await fetch("/api/public/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          centerId: selectedCenter.id,
          serviceSlug: currentService.slug,
          serviceTitle_en: currentService.title_en,
          serviceTitle_ta: currentService.title_ta,
          customerName,
          customerPhone,
          customerNotes,
          docsReadyChecked,
          consentAccepted,
          bookingDate,
          timeSlot: selectedSlot.timeSlot,
          seatLabel: selectedSlot.seatLabel,
          mode,
          holdToken: holdToken || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.message || "Could not complete booking.");
        if (res.status === 409) refreshBookedSlots();
        return;
      }

      setHoldExpiresAt(null);
      setHoldSecondsLeft(0);
      setConfirmedTicket(json.data);

      pushNotification({
        type: "booking_submitted",
        ticketCode: json.data.ticketCode,
        title_en: `Booking Submitted (${json.data.ticketCode})`,
        title_ta: `முன்பதிவு சமர்ப்பிக்கப்பட்டது (${json.data.ticketCode})`,
        message_en: "Sent to your selected CSC partner for verification.",
        message_ta: "CSC மையத்தின் ஒப்புதலுக்கு அனுப்பப்பட்டுள்ளது.",
      });

      try {
        localStorage.setItem(
          "makkal_ai_citizen_profile",
          JSON.stringify({ name: customerName.trim(), phone: customerPhone.trim() })
        );
        const key = "makkal_ai_recent_tickets";
        const raw = localStorage.getItem(key);
        const existing = raw ? JSON.parse(raw) : [];
        const nextItem = {
          ticketCode: json.data.ticketCode,
          serviceTitle_en: json.data.serviceTitle_en,
          serviceTitle_ta: json.data.serviceTitle_ta,
          centerName: json.data.centerName,
          bookingDate: json.data.bookingDate,
          timeSlot: json.data.timeSlot,
        };
        const merged = [
          nextItem,
          ...(Array.isArray(existing)
            ? existing.filter((x: any) => x?.ticketCode !== nextItem.ticketCode)
            : []),
        ].slice(0, 5);
        localStorage.setItem(key, JSON.stringify(merged));
      } catch {}

      refreshBookedSlots(true);
      refreshCalendarSummary();
      notifyAdminCatalogUpdated("bookings");
      onBookingCreated?.(json.data);
    } catch {
      setErrorMsg("Network error while confirming appointment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedTicket) {
    return (
      <div className="space-y-4">
        <BookingNotificationBar
          notifications={notifications}
          language={language}
          onDismiss={(id) => setNotifications((p) => p.filter((x) => x.id !== id))}
          onClearAll={() => setNotifications([])}
        />
        <BookingSuccessScreen
          booking={confirmedTicket}
          center={centers.find((c) => c.id === confirmedTicket.centerId) || selectedCenter}
          service={currentService}
          language={language}
          onBookAnother={() => {
            setConfirmedTicket(null);
            setSelectedSlot(null);
            setWizardStep(2);
          }}
        />
      </div>
    );
  }

  const progressSteps = [
    { id: 2 as const, num: 1, en: "CSC Centre", ta: "CSC மையம்", done: Boolean(selectedCenter) },
    { id: 3 as const, num: 2, en: "Date & Desk", ta: "தேதி & இருக்கை", done: Boolean(selectedSlot) },
    {
      id: 5 as const,
      num: 3,
      en: "Details",
      ta: "விவரங்கள்",
      done: customerName.trim().length >= 2 && /^[6-9]\d{9}$/.test(customerPhone.trim()) && consentAccepted,
    },
    { id: 6 as const, num: 4, en: "Confirm", ta: "உறுதி", done: false },
  ];

  const handleMobilePrimaryAction = () => {
    if (wizardStep === 2 && selectedCenterId) setWizardStep(3);
    else if (wizardStep === 3 && selectedSlot) setWizardStep(5);
    else if (wizardStep === 5) {
      const form = document.getElementById("csc-citizen-details-form") as HTMLFormElement | null;
      if (form) form.requestSubmit();
    } else if (wizardStep === 6) {
      handleConfirmBooking();
    }
  };

  const activeStepMeta = progressSteps.find((s) => s.id === wizardStep) || progressSteps[0];
  const activeStepPct = Math.round((activeStepMeta.num / progressSteps.length) * 100);

  return (
    <div ref={widgetRef} className={`space-y-4 ${compact ? "pb-2" : "pb-24 lg:pb-0"}`}>
      {/* In-App Booking Notifications */}
      <BookingNotificationBar
        notifications={notifications}
        language={language}
        onDismiss={(id) => setNotifications((p) => p.filter((x) => x.id !== id))}
        onClearAll={() => setNotifications([])}
      />

      {/* Responsive Progress Indicator — Hidden when 0 CSC centres exist yet */}
      {!(wizardStep === 2 && !loadingCenters && centers.length === 0) && (
      <nav
        aria-label="Booking progress"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4"
      >
        {/* Mobile & Tablet (< lg) App-Style Numbered Circle Stepper */}
        <div className="lg:hidden space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-[#0B2D55]">
              {isTa
                ? `படி ${activeStepMeta.num} / ${progressSteps.length}`
                : `Step ${activeStepMeta.num} of ${progressSteps.length}`}
            </span>
            {holdSecondsLeft > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#E8A317] text-[#0B2D55] text-[11px] font-extrabold tabular-nums">
                <Lock className="w-3 h-3 text-[#E8A317]" />
                {formatSec(holdSecondsLeft)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 items-start relative">
            {/* Connecting horizontal track */}
            <div
              aria-hidden="true"
              className="absolute top-4 left-[12.5%] right-[12.5%] h-[2px] bg-slate-200 z-0"
            >
              <div
                className="h-full bg-[#1267C5] transition-all duration-300"
                style={{ width: `${Math.max(0, ((activeStepMeta.num - 1) / (progressSteps.length - 1)) * 100)}%` }}
              />
            </div>

            {progressSteps.map((st) => {
              const active = wizardStep === st.id;
              const clickable =
                st.id === 2 ||
                (st.id === 3 && Boolean(selectedCenterId)) ||
                (st.id === 5 && Boolean(selectedSlot)) ||
                (st.id === 6 && Boolean(selectedSlot) && customerName.trim().length >= 2);
              const mobileTaLabel =
                st.id === 2 ? "மையம்" : st.id === 3 ? "தேதி & நேரம்" : st.id === 5 ? "விவரம்" : "உறுதி";
              const mobileEnLabel =
                st.id === 2 ? "Centre" : st.id === 3 ? "Date & Time" : st.id === 5 ? "Details" : "Review";

              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && setWizardStep(st.id)}
                  className="relative z-10 flex flex-col items-center gap-1.5 text-center disabled:cursor-not-allowed"
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition-all shadow-xs ${
                      active
                        ? "bg-[#1267C5] text-white ring-4 ring-blue-100"
                        : st.done
                        ? "bg-[#16A36A] text-white"
                        : "bg-slate-100 text-slate-500 border border-slate-300"
                    }`}
                  >
                    {st.done && !active ? <Check className="w-4 h-4" /> : st.num}
                  </span>
                  <span
                    className={`text-[10.5px] leading-tight font-bold ${
                      active ? "text-[#0B2D55]" : st.done ? "text-[#16A36A]" : "text-slate-400"
                    }`}
                  >
                    {isTa ? mobileTaLabel : mobileEnLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop 4-Step Track (lg+) */}
        <div className="hidden lg:flex items-center justify-between gap-2">
          {progressSteps.map((st, idx) => {
            const active = wizardStep === st.id;
            const clickable =
              st.id === 2 ||
              (st.id === 3 && Boolean(selectedCenterId)) ||
              (st.id === 5 && Boolean(selectedSlot)) ||
              (st.id === 6 && Boolean(selectedSlot) && customerName.trim().length >= 2);
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && setWizardStep(st.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                    active
                      ? "bg-[#EAF3FF] text-[#0B2D55] ring-1 ring-[#1267C5]"
                      : st.done
                      ? "text-[#16A36A] hover:bg-emerald-50"
                      : "text-slate-400 cursor-not-allowed"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 transition-colors ${
                      active
                        ? "bg-[#1267C5] text-white"
                        : st.done
                        ? "bg-[#16A36A] text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {st.done && !active ? <Check className="w-3.5 h-3.5" /> : st.num}
                  </span>
                  <span>{isTa ? st.ta : st.en}</span>
                </button>
                {idx < progressSteps.length - 1 && (
                  <div className="h-[2px] flex-1 bg-slate-200 min-w-[12px]" aria-hidden="true" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </nav>
      )}

      {/* Main 2-Column Desktop / Single-Column Mobile Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Persistent Live Booking Summary (Desktop, non-compact) */}
        {!compact && (
          <aside className="hidden lg:block lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-4 sticky top-24">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1267C5]">
                  {isTa ? "மக்கள் AI ஸ்மார்ட் முன்பதிவு" : "MAKKAL AI SMART BOOKING"}
                </div>
                <h2 className="text-base font-extrabold text-[#0B2D55]">
                  {isTa ? "உங்கள் முன்பதிவு சுருக்கம்" : "Appointment Summary"}
                </h2>
              </div>
              {holdSecondsLeft > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#E8A317] text-[#0B2D55] text-xs font-extrabold tabular-nums">
                  <Lock className="w-3 h-3 text-[#E8A317]" />
                  {formatSec(holdSecondsLeft)}
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#EAF3FF]/70 border border-blue-200/90 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1267C5]">
                    {isTa ? "தேர்ந்தெடுத்த சேவை" : "Selected Service"}
                  </span>
                  <Link
                    href="/#live-catalog"
                    className="text-[10px] font-bold text-[#1267C5] hover:underline"
                  >
                    {isTa ? "முகப்பில் மாற்று" : "Change"}
                  </Link>
                </div>
                <div className="font-extrabold text-[#0B2D55]">
                  {currentService ? (isTa ? currentService.title_ta : currentService.title_en) : "-"}
                </div>
                {!initialService && services.length > 1 && (
                  <select
                    aria-label={isTa ? "சேவையை மாற்றுக" : "Switch service"}
                    value={selectedServiceSlug}
                    onChange={(e) => {
                      setSelectedServiceSlug(e.target.value);
                      setErrorMsg("");
                    }}
                    className="w-full mt-1 h-8 px-2 rounded-lg border border-blue-200 bg-white text-[11px] font-semibold text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
                  >
                    {services.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {isTa ? s.title_ta : s.title_en}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-[#1267C5]" />
                  <span>1. {isTa ? "CSC மையம்" : "Selected CSC Centre"}</span>
                </div>
                <div className="font-extrabold text-[#172B4D] mt-0.5">
                  {selectedCenter ? selectedCenter.centerName : isTa ? "தேர்வு செய்யவில்லை" : "Not selected yet"}
                </div>
                {selectedCenter && (
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {selectedCenter.district} • {selectedCenter.openTime}–{selectedCenter.closeTime}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                  <CalendarCheck2 className="w-3 h-3 text-[#1267C5]" />
                  <span>2. {isTa ? "தேதி, நேரம் & கவுண்டர்" : "Date, Time & Desk"}</span>
                </div>
                <div className="font-extrabold text-[#0B2D55] mt-0.5">
                  {selectedSlot
                    ? `${bookingDate} • ${selectedSlot.timeSlot} • Desk ${selectedSlot.seatLabel}`
                    : `${bookingDate} • ${isTa ? "இருக்கை தேர்வு செய்யவும்" : "Choose Desk"}`}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                  <IndianRupee className="w-3 h-3 text-[#16A36A]" />
                  <span>3. {isTa ? "கட்டணம் & ஆவணங்கள்" : "Fees & Documents"}</span>
                </div>
                <div className="font-bold text-[#172B4D] mt-0.5">
                  {isTa ? "முன்பதிவு: ₹0" : "Slot Booking: ₹0"} •{" "}
                  {currentService && currentService.fee_amount > 0
                    ? `${isTa ? "அரசு கட்டணம்" : "Govt Fee"}: ₹${currentService.fee_amount}`
                    : isTa
                    ? "அரசு சேவை இலவசம்"
                    : "Govt Fee: Free"}
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5 flex items-center gap-1">
                  <FileCheck2 className="w-3 h-3 text-[#16A36A]" />
                  <span>
                    {(currentService?.required_documents || []).length}{" "}
                    {isTa ? "ஆவணங்கள் தேவை" : "required documents"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#EAF3FF] border border-[#1267C5]/20 text-[11px] text-[#0B2D55] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1267C5] shrink-0 mt-0.5" />
              <span>
                {isTa
                  ? "அனைத்து CSC மையங்களும் Admin சரிபார்ப்புக்குப் பிறகே பட்டியலிடப்படுகின்றன."
                  : "All listed CSC centres are Admin-verified before accepting online bookings."}
              </span>
            </div>
          </aside>
        )}

        {/* Right Column: Active Step Screen */}
        <div
          className={`${
            compact ? "lg:col-span-12" : "lg:col-span-8"
          } bg-transparent border-0 p-0 lg:bg-[#F3F6FA] lg:rounded-3xl lg:border lg:border-slate-200 lg:p-6 space-y-4`}
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#DC4545] text-xs font-bold text-[#DC4545]"
            >
              {errorMsg}
            </div>
          )}

          {!compact && currentService && (
            <div className="lg:hidden p-3.5 rounded-2xl bg-white border border-blue-200/90 shadow-2xs space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EAF3FF] text-[#1267C5] flex items-center justify-center shrink-0">
                    <CalendarCheck2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1267C5]">
                      {isTa ? "தேர்ந்தெடுத்த சேவை" : "Select Service"}
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-[#0B2D55] truncate">
                      {isTa ? currentService.title_ta : currentService.title_en}
                    </div>
                  </div>
                </div>
                {!initialService && services.length > 1 ? null : (
                  <Link
                    href="/services"
                    className="shrink-0 text-[11px] font-bold text-[#1267C5] hover:underline"
                  >
                    {isTa ? "மாற்று" : "Change"}
                  </Link>
                )}
              </div>

              {!initialService && services.length > 1 && (
                <select
                  aria-label={isTa ? "சேவையைத் தேர்ந்தெடு" : "Choose the service you need"}
                  value={selectedServiceSlug}
                  onChange={(e) => {
                    setSelectedServiceSlug(e.target.value);
                    setErrorMsg("");
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-xs sm:text-sm font-bold text-[#0B2D55] focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
                >
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {isTa ? s.title_ta : s.title_en}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {wizardStep === 2 && (
            <div key="step-2" className="animate-fade-in">
              <CentreFinderStep
                centers={centers}
                loading={loadingCenters}
                selectedCenterId={selectedCenterId}
                selectedServiceSlug={selectedServiceSlug}
                selectedServiceTitle={
                  currentService ? (isTa ? currentService.title_ta : currentService.title_en) : undefined
                }
                serviceDetailsHref={
                  currentService
                    ? currentService.service_type === "scheme"
                      ? `/schemes/${encodeURIComponent(currentService.slug)}`
                      : `/services/${encodeURIComponent(currentService.slug)}`
                    : "/services"
                }
                officialPortalUrl={currentService?.official_url}
                initialDistrict={resolvedDistrict}
                language={language}
                onSelectCenter={(id) => {
                  if (id !== selectedCenterId) {
                    setSelectedSlot(null);
                    setHoldExpiresAt(null);
                    setHoldSecondsLeft(0);
                  }
                  setSelectedCenterId(id);
                  setErrorMsg("");
                  setWizardStep(3);
                }}
                onContinue={() => setWizardStep(3)}
              />
            </div>
          )}

          {wizardStep === 3 && (
            <div key="step-3" className="animate-fade-in">
              <DateAndDeskStep
                center={selectedCenter}
                calendarSummary={calendarSummary}
                bookingDate={bookingDate}
                bookedKeys={bookedKeys}
                heldByOthersKeys={heldByOthersKeys}
                selectedSlot={selectedSlot}
                holdSecondsLeft={holdSecondsLeft}
                loadingSlots={loadingSlots}
                language={language}
                onChangeDate={(date) => setBookingDate(date)}
                onSelectDesk={handleSelectAndHoldSeat}
                onReleaseHold={handleReleaseHold}
                onContinue={() => setWizardStep(5)}
                onBack={() => setWizardStep(2)}
              />
            </div>
          )}

          {wizardStep === 5 && (
            <div key="step-5" className="animate-fade-in">
              <CitizenDetailsStep
                service={currentService}
                center={selectedCenter}
                bookingDate={bookingDate}
                selectedSlot={selectedSlot}
                customerName={customerName}
                customerPhone={customerPhone}
                customerNotes={customerNotes}
                checkedDocs={checkedDocs}
                consentAccepted={consentAccepted}
                language={language}
                onChangeName={setCustomerName}
                onChangePhone={setCustomerPhone}
                onChangeNotes={setCustomerNotes}
                onToggleDoc={(docId, val) => setCheckedDocs((p) => ({ ...p, [docId]: val }))}
                onToggleConsent={setConsentAccepted}
                onContinueToReview={() => setWizardStep(6)}
                onBack={() => setWizardStep(3)}
              />
            </div>
          )}

          {wizardStep === 6 && (
            <div key="step-6" className="animate-fade-in">
              <BookingReviewStep
                service={currentService}
                center={selectedCenter}
                bookingDate={bookingDate}
                selectedSlot={selectedSlot}
                customerName={customerName}
                customerPhone={customerPhone}
                customerNotes={customerNotes}
                checkedDocs={checkedDocs}
                submitting={submitting}
                errorMsg={errorMsg}
                language={language}
                onEditStep={(step) => setWizardStep(step as 1 | 2 | 3 | 5 | 6)}
                onConfirmBooking={handleConfirmBooking}
                onBack={() => setWizardStep(5)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile & Tablet (< lg) Sticky Bottom Continue Bar (standalone /book page only when active centres exist) */}
      {!compact && (wizardStep !== 2 || centers.length > 0) && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-[0_-6px_24px_rgba(11,45,85,0.12)]">
          <div className="min-w-0 text-xs">
            <div className="font-extrabold text-[#0B2D55] truncate">
              {selectedSlot
                ? `${bookingDate} • ${selectedSlot.timeSlot} (${selectedSlot.seatLabel})`
                : currentService
                ? isTa
                  ? currentService.title_ta
                  : currentService.title_en
                : ""}
            </div>
            {holdSecondsLeft > 0 ? (
              <div className="text-[11px] font-bold text-[#E8A317] flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                <span>
                  {isTa ? `பூட்டல்: ${formatSec(holdSecondsLeft)}` : `Hold ${formatSec(holdSecondsLeft)}`}
                </span>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500 truncate">
                {selectedCenter?.centerName || (isTa ? "CSC மையத்தைத் தேர்வு செய்" : "Choose CSC Centre")}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={
              (wizardStep === 2 && !selectedCenterId) ||
              (wizardStep === 3 && !selectedSlot) ||
              submitting
            }
            onClick={handleMobilePrimaryAction}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#0066CC] hover:bg-[#0B2D55] active:scale-95 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shrink-0 transition-all shadow-sm"
          >
            {wizardStep === 6
              ? submitting
                ? isTa
                  ? "சேமிக்கிறது..."
                  : "Confirming..."
                : isTa
                ? "உறுதிப்படுத்து"
                : "Confirm"
              : wizardStep === 3 && selectedSlot
              ? isTa
                ? "அடுத்து: விவரங்கள் →"
                : "Next: Enter Details →"
              : isTa
              ? "தொடர்க →"
              : "Continue →"}
          </button>
        </div>
      )}
    </div>
  );
};
