"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CscBooking, CscCenter, PublicCscCenter } from "@/types/csc";
import {
  getEffectiveCenterSlotGroups,
  getNowIST,
  isTimeSlotPassedIST,
} from "@/lib/utils/slot-timing";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import { GovernmentService, ServiceCategory } from "@/types/service";
import { SERVICES_DATA } from "@/lib/data/services";
import {
  CORE_SERVICE_CATEGORIES,
  filterCustomAdminCategories,
  matchServicesForCoreCategory,
} from "@/lib/services/category-taxonomy";
import { BookingSuccessScreen } from "@/components/booking/BookingSuccessScreen";
import { MakkalWordmark } from "@/components/shared/MakkalWordmark";
import { Button } from "@/components/ui/Button";
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  Gift,
  Laptop,
  Layers,
  LogOut,
  MapPin,
  PhoneCall,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";

function formatElapsed(iso?: string, nowMs = Date.now()): string {
  if (!iso) return "0m";
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CscDashboardPage() {
  const router = useRouter();
  const [center, setCenter] = useState<Omit<CscCenter, "passwordHash"> | null>(null);
  const [bookings, setBookings] = useState<CscBooking[]>([]);
  const [liveServices, setLiveServices] = useState<GovernmentService[]>(() => SERVICES_DATA);
  const [liveCategories, setLiveCategories] = useState<ServiceCategory[]>([]);
  const [walkinKindFilter, setWalkinKindFilter] = useState<"all" | "service" | "scheme">("all");
  const [selectedWalkinCategory, setSelectedWalkinCategory] = useState<string>("all");
  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [receiptBooking, setReceiptBooking] = useState<CscBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<
    "all" | "pending_approval" | "approved" | "queue" | "online" | "offline" | "history"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [nowMs, setNowMs] = useState(Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState("");

  // Walk-in offline booking modal state
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [walkinSubmitting, setWalkinSubmitting] = useState(false);
  const [walkinForm, setWalkinForm] = useState({
    serviceSlug: SERVICES_DATA[0]?.slug || "income-certificate",
    customerName: "",
    customerPhone: "",
    customerNotes: "",
    bookingDate: todayString(),
    timeSlot: "11:30 AM",
    seatLabel: "C1",
    mode: "offline" as "offline" | "online",
    autoCheckIn: true,
  });
  const [walkinError, setWalkinError] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    centerName: "",
    centerName_ta: "",
    ownerName: "",
    phone: "",
    district: "",
    address: "",
    pincode: "",
    landmark: "",
    photoUrl: "",
    mapUrl: "",
    openTime: "09:30 AM",
    closeTime: "06:30 PM",
    countersCount: 3,
    slotDurationMinutes: 30,
    blockedDates: [] as string[],
    supportsOnline: true,
    supportsOffline: true,
  });
  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  const loadData = React.useCallback(async () => {
    try {
      const res = await fetch("/api/csc/me", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.replace("/csc/login");
        return;
      }
      const json = await res.json();
      if (json?.success && json.data) {
        const c = json.data.center as Omit<CscCenter, "passwordHash">;
        setCenter(c);
        setProfileForm({
          centerName: c.centerName || "",
          centerName_ta: c.centerName_ta || "",
          ownerName: c.ownerName || "",
          phone: c.phone || "",
          district: c.district || "",
          address: c.address || "",
          pincode: c.pincode || "",
          landmark: c.landmark || "",
          photoUrl: c.photoUrl || "",
          mapUrl: c.mapUrl || "",
          openTime: c.openTime || "09:30 AM",
          closeTime: c.closeTime || "06:30 PM",
          countersCount: c.countersCount || 3,
          slotDurationMinutes: c.slotDurationMinutes || 30,
          blockedDates: Array.isArray(c.blockedDates) ? c.blockedDates : [],
          supportsOnline: Boolean(c.supportsOnline),
          supportsOffline: Boolean(c.supportsOffline),
        });
        setBookings(json.data.bookings || []);
        if (Array.isArray(json.data.catalog?.services) && json.data.catalog.services.length > 0) {
          setLiveServices(json.data.catalog.services as GovernmentService[]);
        }
        if (Array.isArray(json.data.catalog?.categories)) {
          setLiveCategories(json.data.catalog.categories as ServiceCategory[]);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
    const poll = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadData();
      }
    }, 15_000);
    return () => clearInterval(poll);
  }, [loadData]);

  // Tick every 5 seconds when visible for live customer wait duration ("evlo nera irrukanga")
  useEffect(() => {
    const id = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        setNowMs(Date.now());
      }
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const handleAction = async (
    bookingId: string,
    action: "approve" | "reject" | "check_in" | "start_service" | "complete" | "no_show"
  ) => {
    let reason: string | undefined;
    if (action === "reject") {
      reason = window.prompt("Optional reason for rejecting this slot:") || "Slot unavailable at selected time.";
    }
    setBusyId(bookingId);
    setActionMsg("");
    try {
      const res = await fetch(`/api/csc/bookings/${encodeURIComponent(bookingId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? json.data : b)));
        setActionMsg(`Ticket ${json.data.ticketCode} updated to ${json.data.status}.`);
        notifyAdminCatalogUpdated("csc");
      }
    } finally {
      setBusyId(null);
    }
  };

  const openWalkinForService = (svc?: GovernmentService) => {
    const targetSlug = svc?.slug || walkinForm.serviceSlug || liveServices[0]?.slug || "income-certificate";
    const nowIst = getNowIST();
    const today = nowIst.dateStr;
    const maxCounters = Math.min(Math.max(center?.countersCount || 3, 1), 6);
    const allSlots = getEffectiveCenterSlotGroups(center).flatMap((g) => g.slots);
    const prefix = walkinForm.mode === "online" ? "V" : "C";
    const pool = Array.from({ length: maxCounters }, (_, i) => `${prefix}${i + 1}`);

    const getOccupiedNums = (slot: string) => {
      const nums = new Set<string>();
      for (const b of bookings) {
        if (
          b.bookingDate === today &&
          b.timeSlot === slot &&
          b.status !== "cancelled" &&
          b.status !== "rejected" &&
          b.status !== "no_show"
        ) {
          const match = b.seatLabel?.match(/(\d+)/);
          nums.add(match ? match[1] : b.seatLabel);
        }
      }
      return nums;
    };

    const nextValidSlot =
      allSlots.find((s) => !isTimeSlotPassedIST(today, s, nowIst) && getOccupiedNums(s).size < maxCounters) ||
      allSlots.find((s) => !isTimeSlotPassedIST(today, s, nowIst)) ||
      allSlots[0] ||
      "11:30 AM";

    const occupiedForSlot = getOccupiedNums(nextValidSlot);
    const nextSeat =
      pool.find((s) => {
        const m = s.match(/(\d+)/);
        return !occupiedForSlot.has(m ? m[1] : s);
      }) || pool[0]!;

    setWalkinError("");
    setWalkinForm((f) => ({
      ...f,
      serviceSlug: targetSlug,
      bookingDate: today,
      timeSlot: nextValidSlot,
      seatLabel: nextSeat,
    }));
    setWalkinOpen(true);
  };

  const handleCreateWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalkinError("");
    setWalkinSubmitting(true);
    const srv =
      liveServices.find((s) => s.slug === walkinForm.serviceSlug) ||
      liveServices[0] ||
      SERVICES_DATA[0]!;
    try {
      const res = await fetch("/api/csc/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...walkinForm,
          serviceTitle_en: srv.title_en,
          serviceTitle_ta: srv.title_ta,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setWalkinError(json?.message || "Failed to add offline walk-in booking.");
        return;
      }
      const createdBooking = json.data as CscBooking;
      setBookings((prev) => [createdBooking, ...prev]);
      notifyAdminCatalogUpdated("csc");
      setWalkinOpen(false);
      setWalkinForm((f) => ({ ...f, customerName: "", customerPhone: "", customerNotes: "" }));
      setActionMsg(`Application submitted! Receipt ${createdBooking.ticketCode} ready to print or share.`);
      setReceiptBooking(createdBooking);
    } catch {
      setWalkinError("Network error recording walk-in.");
    } finally {
      setWalkinSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setProfileSaving(true);
    try {
      const res = await fetch("/api/csc/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setProfileError(json?.message || "Failed to update center profile.");
        return;
      }
      setCenter(json.data);
      setProfileOpen(false);
      setActionMsg("CSC Center Photo, Location & Contact updated successfully!");
    } catch {
      setProfileError("Network error updating profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/csc/logout", { method: "POST" }).catch(() => {});
    router.replace("/csc/login");
  };

  const stats = useMemo(() => {
    return {
      pending: bookings.filter((b) => b.status === "pending_approval").length,
      approved: bookings.filter((b) => b.status === "approved").length,
      waiting: bookings.filter((b) => b.status === "checked_in" || b.status === "in_progress").length,
      completed: bookings.filter((b) => b.status === "completed").length,
      online: bookings.filter((b) => b.mode === "online").length,
      offline: bookings.filter((b) => b.mode === "offline").length,
    };
  }, [bookings]);

  // Real-time available slots & seats for Walk-In Modal (already-booked/approved slots hidden)
  const walkinAvailability = useMemo(() => {
    const maxCounters = Math.min(Math.max(center?.countersCount || 3, 1), 6);
    const effectiveSlots = getEffectiveCenterSlotGroups(center).flatMap((g) => g.slots);
    const occupiedNumsBySlot = new Map<string, Set<string>>();

    for (const b of bookings) {
      if (
        b.bookingDate === walkinForm.bookingDate &&
        b.status !== "cancelled" &&
        b.status !== "rejected" &&
        b.status !== "no_show"
      ) {
        const match = b.seatLabel?.match(/(\d+)/);
        const num = match ? match[1] : b.seatLabel;
        if (!occupiedNumsBySlot.has(b.timeSlot)) occupiedNumsBySlot.set(b.timeSlot, new Set());
        occupiedNumsBySlot.get(b.timeSlot)!.add(num);
      }
    }

    const nowIst = getNowIST();
    const availableSlots = effectiveSlots.filter((slot) => {
      if (isTimeSlotPassedIST(walkinForm.bookingDate, slot, nowIst)) return false;
      const taken = occupiedNumsBySlot.get(slot);
      return !taken || taken.size < maxCounters;
    });

    const prefix = walkinForm.mode === "online" ? "V" : "C";
    const seatPool = Array.from({ length: maxCounters }, (_, i) => `${prefix}${i + 1}`);
    const takenForCurrent = occupiedNumsBySlot.get(walkinForm.timeSlot) || new Set<string>();
    const availableSeats = seatPool.filter((seat) => {
      const m = seat.match(/(\d+)/);
      return !takenForCurrent.has(m ? m[1] : seat);
    });

    return { maxCounters, occupiedNumsBySlot, availableSlots, availableSeats };
  }, [center, bookings, walkinForm.bookingDate, walkinForm.timeSlot, walkinForm.mode]);

  const filteredBookings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((b) => {
      if (q) {
        const hay = `${b.ticketCode} ${b.customerName} ${b.customerPhone} ${b.serviceTitle_en} ${b.seatLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      switch (filterTab) {
        case "pending_approval":
          return b.status === "pending_approval";
        case "approved":
          return b.status === "approved";
        case "queue":
          return b.status === "checked_in" || b.status === "in_progress";
        case "online":
          return b.mode === "online";
        case "offline":
          return b.mode === "offline" || b.bookingSource === "offline_walkin";
        case "history":
          return b.status === "completed" || b.status === "rejected" || b.status === "no_show";
        default:
          return true;
      }
    });
  }, [bookings, filterTab, searchTerm]);

  const walkinCategoryGroups = useMemo(() => {
    const customCats = filterCustomAdminCategories(liveCategories, liveServices);
    const groups: Array<{
      id: string;
      num: string;
      title_en: string;
      title_ta: string;
      items: GovernmentService[];
    }> = [];

    for (const def of CORE_SERVICE_CATEGORIES) {
      const matched = matchServicesForCoreCategory(def, liveServices, customCats);
      groups.push({
        id: def.id,
        num: def.num,
        title_en: def.title_en,
        title_ta: def.title_ta,
        items: matched,
      });
    }

    customCats.forEach((cat, idx) => {
      const matched = liveServices.filter(
        (svc) =>
          svc.category_id === cat.id ||
          svc.category_id === cat.slug ||
          (svc.category_en && svc.category_en.toLowerCase() === cat.name_en.toLowerCase())
      );
      groups.push({
        id: cat.id,
        num: String(CORE_SERVICE_CATEGORIES.length + idx + 1).padStart(2, "0"),
        title_en: cat.name_en,
        title_ta: cat.name_ta || cat.name_en,
        items: matched,
      });
    });

    return groups;
  }, [liveCategories, liveServices]);

  const serviceOnlyList = useMemo(
    () => liveServices.filter((s) => s.service_type !== "scheme"),
    [liveServices]
  );

  const schemeOnlyList = useMemo(
    () => liveServices.filter((s) => s.service_type === "scheme"),
    [liveServices]
  );

  const filteredWalkinServices = useMemo(() => {
    let base =
      selectedWalkinCategory === "all"
        ? liveServices
        : walkinCategoryGroups.find((g) => g.id === selectedWalkinCategory)?.items || liveServices;
    if (walkinKindFilter === "service") {
      base = base.filter((s) => s.service_type !== "scheme");
    } else if (walkinKindFilter === "scheme") {
      base = base.filter((s) => s.service_type === "scheme");
    }
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.title_en.toLowerCase().includes(q) ||
        (s.title_ta && s.title_ta.toLowerCase().includes(q)) ||
        (s.department_en && s.department_en.toLowerCase().includes(q)) ||
        (s.category_en && s.category_en.toLowerCase().includes(q))
    );
  }, [liveServices, walkinCategoryGroups, selectedWalkinCategory, walkinKindFilter, catalogSearch]);

  const selectedWalkinService = useMemo(
    () => liveServices.find((s) => s.slug === walkinForm.serviceSlug) || liveServices[0] || null,
    [liveServices, walkinForm.serviceSlug]
  );

  const receiptService = useMemo(
    () =>
      receiptBooking
        ? liveServices.find((s) => s.slug === receiptBooking.serviceSlug) || null
        : null,
    [liveServices, receiptBooking]
  );

  const publicCenterForReceipt: PublicCscCenter | null = useMemo(() => {
    if (!center) return null;
    return {
      id: center.id,
      cscCode: center.cscCode,
      centerName: center.centerName,
      centerName_ta: center.centerName_ta,
      ownerName: center.ownerName,
      phone: center.phone,
      district: center.district,
      address: center.address,
      pincode: center.pincode,
      landmark: center.landmark,
      photoUrl: center.photoUrl,
      mapUrl: center.mapUrl,
      countersCount: center.countersCount,
      slotDurationMinutes: center.slotDurationMinutes,
      blockedDates: center.blockedDates,
      customTimeSlots: center.customTimeSlots,
      supportsOnline: center.supportsOnline,
      supportsOffline: center.supportsOffline,
      openTime: center.openTime,
      closeTime: center.closeTime,
      servicesOffered: center.servicesOffered,
      rating: center.rating,
      approvalStatus: center.approvalStatus,
      createdAt: center.createdAt,
      updatedAt: center.updatedAt,
    };
  }, [center]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB] text-sm font-bold text-[#0B2D55]">
        Loading CSC Partner Panel...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      {/* Slim Governance Top Strip */}
      <div className="bg-[#0B2D55] text-white text-[11px] py-1.5 px-4 sm:px-6 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-[#FFB800]" />
            <span className="font-semibold text-blue-100">
              Tamil Nadu e-Governance • Makkal AI CSC Partner Portal
            </span>
          </div>
          <div className="flex items-center gap-3 text-blue-100/90 font-medium">
            <span className="text-emerald-300 font-bold">FREE Partner (₹0)</span>
          </div>
        </div>
      </div>

      {/* Crisp White DPI Sticky Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-[0_2px_10px_rgba(11,45,85,0.04)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/csc/dashboard" className="shrink-0 flex items-center py-1">
              <MakkalWordmark variant="dark" size="sm" />
            </Link>

            <nav className="hidden xl:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setFilterTab("all")}
                className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  filterTab === "all"
                    ? "bg-[#EAF3FF] text-[#00529B]"
                    : "text-slate-600 hover:text-[#0B2D55] hover:bg-slate-100"
                }`}
              >
                Operator Queue
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("pending_approval")}
                className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                  filterTab === "pending_approval"
                    ? "bg-[#EAF3FF] text-[#00529B]"
                    : "text-slate-600 hover:text-[#0B2D55] hover:bg-slate-100"
                }`}
              >
                <span>Pending Alerts</span>
                {stats.pending > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none">
                    {stats.pending}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  document.getElementById("csc-walkin-catalog")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap text-slate-600 hover:text-[#0B2D55] hover:bg-slate-100 transition-colors"
              >
                Walk-In Booking
              </button>
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap text-slate-600 hover:text-[#0B2D55] hover:bg-slate-100 transition-colors"
              >
                Center Profile
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openWalkinForService()}
              className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4 text-[#FFB800] shrink-0" />
              <span className="hidden sm:inline">Add Offline Walk-In</span>
              <span className="sm:hidden">Walk-In</span>
            </button>

            <div className="hidden md:flex items-center gap-2 pl-2.5 border-l border-slate-200">
              <Image
                src={center?.photoUrl || "/assets/icon-192x192.png"}
                alt={center?.centerName || "CSC Center"}
                width={34}
                height={34}
                unoptimized
                className="w-8 h-8 rounded-full object-cover border border-slate-200"
              />
              <div className="text-left leading-tight">
                <div className="text-xs font-extrabold text-[#0B2D55] max-w-[160px] truncate">
                  {center?.ownerName || center?.centerName}
                </div>
                <div className="text-[10px] font-semibold text-slate-500">
                  {center?.cscCode} • Approved
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile & Tablet (< xl) Quick Navigation Strip */}
        <div className="xl:hidden border-t border-slate-100 bg-[#F8FAFC] px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFilterTab("all")}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
              filterTab === "all"
                ? "bg-[#00529B] text-white border-[#00529B]"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Operator Queue
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("pending_approval")}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border inline-flex items-center gap-1.5 transition-colors ${
              filterTab === "pending_approval"
                ? "bg-[#00529B] text-white border-[#00529B]"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            <span>Pending Alerts</span>
            {stats.pending > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none">
                {stats.pending}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              document.getElementById("csc-walkin-catalog")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border bg-white text-slate-700 border-slate-200"
          >
            Walk-In Booking
          </button>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border bg-white text-slate-700 border-slate-200"
          >
            Center Profile
          </button>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 flex-1">
        {/* Clean White DPI Hero & 2x2 Live KPI Card */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left 7 Cols: Center Identity, Search & Profile Actions */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#00529B] text-[11px] font-bold">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{center?.cscCode || "CSC"} • Approved e-Sevai Partner</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                  {center?.countersCount} Counters Active
                </span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2D55] tracking-tight">
                  {center?.centerName || "CSC Partner Dashboard"}
                </h1>
                {center && (
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00529B] shrink-0" />
                      <span>{center.address}, {center.district} – {center.pincode}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                      <PhoneCall className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{center.phone}</span>
                    </span>
                    <span>🕒 {center.openTime} – {center.closeTime}</span>
                  </p>
                )}
              </div>

              {/* Ticket / Citizen Search + Quick Profile Edit */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search ticket ID, citizen name, mobile, or service..."
                    className="w-full min-h-[48px] sm:min-h-[50px] pl-10 pr-4 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 bg-slate-50/60 focus:bg-white focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="min-h-[48px] sm:min-h-[50px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-[#0B2D55] inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                >
                  <Edit3 className="w-4 h-4 text-[#00529B]" />
                  <span>Center Photo &amp; Info</span>
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Clean 2x2 Real KPI Grid */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200 p-3.5 space-y-3">
                <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-3">
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 min-h-[92px] flex flex-col justify-between">
                    <div className="text-[11px] font-semibold text-amber-700">Pending Approval</div>
                    <div className="text-2xl font-black text-[#0B2D55] mt-0.5">{stats.pending}</div>
                    <div className="text-[10.5px] text-slate-500">Awaiting review</div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 min-h-[92px] flex flex-col justify-between">
                    <div className="text-[11px] font-semibold text-[#00529B]">Approved Slots</div>
                    <div className="text-2xl font-black text-[#0B2D55] mt-0.5">{stats.approved}</div>
                    <div className="text-[10.5px] text-slate-500">Confirmed queue</div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 min-h-[92px] flex flex-col justify-between">
                    <div className="text-[11px] font-semibold text-purple-700">Live Queue Now</div>
                    <div className="text-2xl font-black text-[#0B2D55] mt-0.5">{stats.waiting}</div>
                    <div className="text-[10.5px] text-slate-500">Checked-in / active</div>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 min-h-[92px] flex flex-col justify-between">
                    <div className="text-[11px] font-semibold text-emerald-700">Completed</div>
                    <div className="text-2xl font-black text-[#0B2D55] mt-0.5">{stats.completed}</div>
                    <div className="text-[10.5px] text-slate-500">Delivered tokens</div>
                  </div>
                </div>
                <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Laptop className="w-3.5 h-3.5 text-[#00529B]" />
                    <span>Online: {stats.online}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-700" />
                    <span>Offline Walk-In: {stats.offline}</span>
                  </span>
                  {center?.mapUrl && (
                    <a
                      href={center.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00529B] hover:underline"
                    >
                      Map Link →
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {actionMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between animate-fade-in">
            <span>{actionMsg}</span>
            <button type="button" onClick={() => setActionMsg("")}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Pending Customer Slot Requests (3-Col Card Grid matching reference) */}
        {stats.pending > 0 && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-600" />
                <h2 className="text-base sm:text-lg font-extrabold text-[#0B2D55]">
                  {stats.pending} Customer Slot Request{stats.pending > 1 ? "s" : ""} Waiting for Approval
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFilterTab("pending_approval")}
                className="text-xs font-bold text-[#00529B] hover:underline"
              >
                View All Pending ({stats.pending}) →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookings
                .filter((b) => b.status === "pending_approval")
                .slice(0, 6)
                .map((b) => (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between gap-3 hover:border-[#00529B] transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-[#0B2D55] truncate">
                            {b.customerName}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            {b.ticketCode} • {b.customerPhone}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          Pending
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700 pt-1">
                        {b.serviceTitle_en}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {b.bookingDate} • {b.timeSlot} • Desk <strong>{b.seatLabel}</strong> ({b.mode.toUpperCase()})
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleAction(b.id, "approve")}
                        className="flex-1 py-2 px-3 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-xs transition-colors"
                      >
                        Approve Slot
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleAction(b.id, "reject")}
                        className="py-2 px-3 rounded-lg border border-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-slate-700 font-bold text-xs transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Unified Operator Counter Queue & Bookings Table */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B2D55]">
                Operator Counter Queue — {center?.centerName}
              </h2>
              <p className="text-xs text-slate-500">
                Manage Online Customer Slots and Offline Walk-In Counter Customers in one unified queue.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadData}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => openWalkinForService()}
                className="px-3.5 py-2 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Issue Walk-In Token</span>
              </button>
            </div>
          </div>

          {/* Clean Pill Filters */}
          <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center sm:flex-wrap gap-2 overflow-x-auto no-scrollbar">
            {[
              { id: "all", label: `All Bookings (${bookings.length})` },
              { id: "online", label: `Online (${stats.online})` },
              { id: "offline", label: `Offline / Walk-In (${stats.offline})` },
              { id: "pending_approval", label: `Pending Approval (${stats.pending})` },
              { id: "approved", label: `Approved (${stats.approved})` },
              { id: "queue", label: `Live Queue & Wait Timer (${stats.waiting})` },
              { id: "history", label: "Completed / Rejected" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id as any)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  filterTab === tab.id
                    ? "bg-[#0B2D55] text-white shadow-2xs"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Mobile & Portrait Tablet Card View (< md) — Zero Horizontal Scroll / Zero Overlap */}
          <div className="md:hidden divide-y divide-slate-200">
            {filteredBookings.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                No bookings found in this view.
              </div>
            ) : (
              filteredBookings.map((b) => (
                <div key={`mob-${b.id}`} className="p-4 space-y-3 bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#00529B]">{b.ticketCode}</div>
                      <div className="text-base font-extrabold text-[#0B2D55]">{b.customerName}</div>
                      <div className="text-xs font-semibold text-slate-500">{b.customerPhone}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 justify-end">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          b.mode === "online"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {b.mode === "online" ? "ONLINE" : "OFFLINE"}
                      </span>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-800">
                        {b.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F4F8FD] border border-slate-200/80 space-y-1 text-xs">
                    <div className="font-bold text-slate-900">{b.serviceTitle_en}</div>
                    <div className="text-slate-600">
                      {b.bookingDate} • {b.timeSlot} • <strong className="text-[#0B2D55]">Seat {b.seatLabel}</strong>
                    </div>
                    {b.customerNotes && (
                      <div className="text-[11px] text-slate-500">{b.customerNotes}</div>
                    )}
                    {(b.status === "checked_in" || b.status === "in_progress") && b.checkedInAt && (
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Wait: {formatElapsed(b.checkedInAt, nowMs)}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {b.status === "pending_approval" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleAction(b.id, "approve")}
                          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleAction(b.id, "reject")}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                    {b.status === "approved" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleAction(b.id, "check_in")}
                          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          <UserCheck className="w-4 h-4" />
                          <span>Check-In</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleAction(b.id, "reject")}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-xs"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {b.status === "checked_in" && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleAction(b.id, "start_service")}
                          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-4 h-4" />
                          <span>Start Service</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleAction(b.id, "no_show")}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs"
                        >
                          No-Show
                        </button>
                      </>
                    )}
                    {b.status === "in_progress" && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleAction(b.id, "complete")}
                        className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete</span>
                      </button>
                    )}
                    {(b.status === "approved" ||
                      b.status === "checked_in" ||
                      b.status === "in_progress" ||
                      b.status === "completed") && (
                      <button
                        type="button"
                        onClick={() => setReceiptBooking(b)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-200 bg-[#EAF3FF] hover:bg-blue-100 text-[#00529B] font-bold text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Receipt</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                <tr>
                  <th className="px-4 py-3">Token / Citizen</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Slot &amp; Counter</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Status &amp; Wait Time</th>
                  <th className="px-4 py-3 text-right">Operator Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No bookings found in this view.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-[#00529B]">{b.ticketCode}</div>
                        <div className="font-bold text-[#0B2D55]">{b.customerName}</div>
                        <div className="text-[11px] text-slate-500">{b.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">{b.serviceTitle_en}</div>
                        {b.customerNotes && (
                          <div className="text-[11px] text-slate-500 line-clamp-1">{b.customerNotes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{b.bookingDate}</div>
                        <div className="text-[11px] text-slate-600">
                          {b.timeSlot} • <strong className="text-[#0B2D55]">Seat {b.seatLabel}</strong>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            b.mode === "online"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {b.mode === "online" ? "ONLINE" : "OFFLINE"}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {b.bookingSource === "offline_walkin" ? "Offline Walk-In" : "Customer Online"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-800">
                          {b.status.replace("_", " ")}
                        </span>
                        {(b.status === "checked_in" || b.status === "in_progress") && b.checkedInAt && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                            <Clock className="w-3 h-3" />
                            <span>Wait: {formatElapsed(b.checkedInAt, nowMs)}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {b.status === "pending_approval" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "approve")}
                              className="px-3 py-1.5 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "reject")}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        {b.status === "approved" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "check_in")}
                              className="px-3 py-1.5 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Check-In</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "reject")}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-[11px]"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {b.status === "checked_in" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "start_service")}
                              className="px-3 py-1.5 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Start Service</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "no_show")}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-[11px]"
                            >
                              No-Show
                            </button>
                          </>
                        )}
                        {b.status === "in_progress" && (
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => handleAction(b.id, "complete")}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete</span>
                          </button>
                        )}
                        {(b.status === "approved" ||
                          b.status === "checked_in" ||
                          b.status === "in_progress" ||
                          b.status === "completed") && (
                          <button
                            type="button"
                            onClick={() => setReceiptBooking(b)}
                            className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-[#EAF3FF] hover:bg-blue-100 text-[#00529B] font-bold text-[11px] inline-flex items-center gap-1"
                            title="View, Print or Download Citizen Receipt"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Receipt</span>
                          </button>
                        )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 12 Service Categories & Direct Walk-In Counter Application Section */}
        <section
          id="csc-walkin-catalog"
          className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#00529B] text-[10.5px] font-bold">
                <Layers className="w-3.5 h-3.5" />
                <span>{walkinCategoryGroups.length} Service Categories &amp; Welfare Schemes • Walk-In Counter</span>
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0B2D55]">
                Handle Walk-In Citizens: Services &amp; Welfare Schemes (Direct Application &amp; Instant Receipt)
              </h2>
              <p className="text-xs text-slate-500">
                Click any service or welfare scheme below to register a walk-in citizen and immediately issue an official printable QR receipt.
              </p>
            </div>
            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search service or welfare scheme..."
                className="w-full min-h-[48px] sm:min-h-[50px] pl-10 pr-4 rounded-xl border border-slate-300 text-base font-medium text-[#172B4D] placeholder:text-slate-400 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>
          </div>

          {/* Type Filter Switcher: All | Services Only | Welfare Schemes Only */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWalkinKindFilter("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-colors ${
                walkinKindFilter === "all"
                  ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All ({liveServices.length})
            </button>
            <button
              type="button"
              onClick={() => setWalkinKindFilter("service")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-colors ${
                walkinKindFilter === "service"
                  ? "bg-[#00529B] text-white border-[#00529B]"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#00529B]"
              }`}
            >
              Government Services ({serviceOnlyList.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setWalkinKindFilter("scheme");
                setSelectedWalkinCategory("all");
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border inline-flex items-center gap-1.5 transition-colors ${
                walkinKindFilter === "scheme"
                  ? "bg-[#D97706] text-white border-[#D97706]"
                  : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Welfare Schemes ({schemeOnlyList.length})</span>
            </button>
          </div>

          {/* 12 Service Categories Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedWalkinCategory("all")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors shrink-0 ${
                selectedWalkinCategory === "all"
                  ? "bg-[#00529B] text-white border-[#00529B]"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All Categories ({liveServices.length})
            </button>
            {walkinCategoryGroups.map((grp) => {
              const active = selectedWalkinCategory === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    setSelectedWalkinCategory(grp.id);
                    if (walkinKindFilter === "scheme" && grp.id !== "schemes") {
                      setWalkinKindFilter("all");
                    }
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                    active
                      ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-[#00529B] hover:bg-[#EAF3FF]/50"
                  }`}
                >
                  <span>
                    {grp.num}. {grp.title_en}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {grp.items.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Walk-In Counter Service & Welfare Scheme Cards */}
          {filteredWalkinServices.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
              No live services or schemes matched this filter. Select &ldquo;All Categories&rdquo; or use &ldquo;Issue Walk-In Token&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredWalkinServices.map((srv) => {
                const isScheme = srv.service_type === "scheme";
                return (
                  <div
                    key={srv.slug}
                    className={`rounded-xl border p-4 shadow-2xs transition-all flex flex-col justify-between gap-3 ${
                      isScheme
                        ? "border-amber-200/90 bg-amber-50/25 hover:border-amber-500"
                        : "border-slate-200 bg-white hover:border-[#00529B]"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        {isScheme ? (
                          <span className="px-2 py-0.5 rounded bg-[#D97706] text-white text-[10px] font-extrabold uppercase inline-flex items-center gap-1 shrink-0">
                            <Gift className="w-3 h-3" />
                            <span>WELFARE SCHEME</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-[#EAF3FF] text-[#00529B] text-[10px] font-extrabold leading-snug line-clamp-1 min-w-0">
                            {srv.category_en || "Government Service"}
                          </span>
                        )}
                        <span
                          title={srv.fee_en || undefined}
                          className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap"
                        >
                          {srv.fee_amount === 0
                            ? "Free (₹0)"
                            : srv.fee_amount
                            ? `₹${srv.fee_amount}`
                            : "Standard"}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#0B2D55] line-clamp-2 leading-snug">
                        {srv.title_en}
                      </h3>
                      {isScheme && (srv.benefits || srv.short_desc_en) && (
                        <p className="text-[11px] text-amber-900/90 line-clamp-2 leading-snug">
                          {srv.benefits || srv.short_desc_en}
                        </p>
                      )}
                      <div className="text-[11px] text-slate-500 flex items-center justify-between gap-2">
                        <span className="whitespace-nowrap shrink-0">
                          {srv.required_documents?.length || 0} docs
                        </span>
                        <span
                          title={isScheme ? `${srv.eligibility_en?.length || 0} criteria` : srv.processing_time_en || "Standard"}
                          className="truncate text-right"
                        >
                          {isScheme
                            ? `${srv.eligibility_en?.length || 0} criteria`
                            : srv.processing_time_en || "Standard"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openWalkinForService(srv)}
                      className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl text-white text-xs font-bold leading-snug text-center inline-flex items-center justify-center gap-1.5 transition-colors ${
                        isScheme
                          ? "bg-[#D97706] hover:bg-amber-700"
                          : "bg-[#00529B] hover:bg-[#0B2D55]"
                      }`}
                    >
                      <span>{isScheme ? "Apply Scheme & Issue Receipt" : "Apply & Issue Receipt"}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Clean DPI Bottom Support Strip */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm font-extrabold text-[#0B2D55]">
              Need help with a CSC booking or citizen checklist?
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ask Makkal AI in Tamil or English, or verify service guides before counter processing.
            </p>
          </div>
          <Link
            href="/assistant"
            className="px-4 py-2 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-bold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            Ask Makkal AI
          </Link>
        </div>
      </main>

      {/* Clean White DPI Partner Footer */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <span className="font-black text-[#07152D] tracking-tight">makkal <span className="text-[#0066CC]">ai</span></span>
            <span aria-hidden="true" className="text-slate-300">|</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#00529B] border border-blue-200/70 text-[11px] font-bold">
              CSC Partner Operations Portal
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-600">
            <Link href="/book" className="hover:text-[#00529B] transition-colors">Public Booking</Link>
            <Link href="/services" className="hover:text-[#00529B] transition-colors">Services</Link>
            <Link href="/track" className="hover:text-[#00529B] transition-colors">Track Ticket</Link>
            <Link href="/help" className="hover:text-[#00529B] transition-colors">Help &amp; FAQs</Link>
          </div>

          <div className="text-[11px] text-slate-500">
            © 2027 MAKKAL AI • Powered by <strong className="text-[#0B2D55]">SAISNOVA Technologies</strong>
          </div>
        </div>
      </footer>

      {/* CSC Profile / Photo / Location Modal */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07152D]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="csc-profile-modal-title"
        >
          <div className="bg-white w-full sm:max-w-[820px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-scale-in">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0066CC]">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>CSC Partner Settings</span>
                </span>
                <h2 id="csc-profile-modal-title" className="text-lg sm:text-xl font-extrabold text-[#07152D] truncate mt-0.5">
                  CSC Center Profile, Photo &amp; Location
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#07152D] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto bg-[#F4F8FD] p-5 sm:p-7 space-y-5">
                {profileError && (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 font-bold">
                    {profileError}
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <Image
                      src={profileForm.photoUrl || "/assets/icon-192x192.png"}
                      alt="Preview"
                      width={72}
                      height={72}
                      unoptimized
                      className="w-18 h-18 rounded-2xl object-cover border border-slate-300 shrink-0"
                    />
                    <div className="flex-1 space-y-2">
                      <label className="block text-sm font-bold text-[#172B4D]">Center Photo (Upload or URL)</label>
                      <input
                        type="text"
                        value={profileForm.photoUrl}
                        onChange={(e) => setProfileForm({ ...profileForm, photoUrl: e.target.value })}
                        placeholder="https://... or upload image below"
                        className="w-full min-h-[48px] sm:min-h-[50px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file || file.size > 180_000) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setProfileForm((p) => ({ ...p, photoUrl: reader.result as string }));
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                        className="text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#EAF3FF] file:text-[#0066CC] file:font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Center Name *</label>
                      <input
                        required
                        value={profileForm.centerName}
                        onChange={(e) => setProfileForm({ ...profileForm, centerName: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Mobile Number *</label>
                      <input
                        required
                        pattern="[6-9][0-9]{9}"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">District *</label>
                      <input
                        required
                        value={profileForm.district}
                        onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Pincode *</label>
                      <input
                        required
                        pattern="[0-9]{6}"
                        value={profileForm.pincode}
                        onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Full Address *</label>
                    <input
                      required
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Landmark</label>
                      <input
                        value={profileForm.landmark}
                        onChange={(e) => setProfileForm({ ...profileForm, landmark: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Open Time</label>
                      <input
                        value={profileForm.openTime}
                        onChange={(e) => setProfileForm({ ...profileForm, openTime: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Close Time</label>
                      <input
                        value={profileForm.closeTime}
                        onChange={(e) => setProfileForm({ ...profileForm, closeTime: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Service Desks (1–6)</label>
                      <input
                        type="number"
                        min={1}
                        max={6}
                        value={profileForm.countersCount}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            countersCount: Math.min(6, Math.max(1, Number(e.target.value) || 3)),
                          })
                        }
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Appointment Duration</label>
                      <select
                        value={profileForm.slotDurationMinutes}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            slotDurationMinutes: Number(e.target.value) || 30,
                          })
                        }
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        {[15, 20, 30, 45, 60].map((m) => (
                          <option key={m} value={m}>
                            {m} minutes per slot
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-[#172B4D]">Block Holidays / Closed Dates</label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="date"
                        value={newHolidayDate}
                        onChange={(e) => setNewHolidayDate(e.target.value)}
                        className="flex-1 min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newHolidayDate) return;
                          setProfileForm((p) => ({
                            ...p,
                            blockedDates: p.blockedDates.includes(newHolidayDate)
                              ? p.blockedDates
                              : [...p.blockedDates, newHolidayDate].sort(),
                          }));
                          setNewHolidayDate("");
                        }}
                        className="min-h-[48px] sm:min-h-[52px] px-5 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-sm font-bold shrink-0"
                      >
                        Block Date
                      </button>
                    </div>
                    {profileForm.blockedDates.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {profileForm.blockedDates.map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FD] border border-rose-200 text-rose-800 text-xs font-bold"
                          >
                            {d}
                            <button
                              type="button"
                              onClick={() =>
                                setProfileForm((p) => ({
                                  ...p,
                                  blockedDates: p.blockedDates.filter((x) => x !== d),
                                }))
                              }
                              aria-label={`Unblock ${d}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Google Maps Location URL</label>
                    <input
                      type="url"
                      value={profileForm.mapUrl}
                      onChange={(e) => setProfileForm({ ...profileForm, mapUrl: e.target.value })}
                      placeholder="https://maps.google.com/..."
                      className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                    />
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 px-5 sm:px-7 py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 shrink-0">
                <Button type="button" variant="outline" onClick={() => setProfileOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={profileSaving} className="min-w-[220px]">
                  {profileSaving ? "Saving Profile..." : "Save Center Photo, Address & Mobile"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Offline Walk-In Booking & Instant Receipt Modal */}
      {walkinOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07152D]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="csc-walkin-modal-title"
        >
          <div className="bg-white w-full sm:max-w-[840px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-scale-in">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0066CC]">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>CSC Walk-In Counter</span>
                </span>
                <h2 id="csc-walkin-modal-title" className="text-lg sm:text-xl font-extrabold text-[#07152D] truncate mt-0.5">
                  CSC Walk-In Application &amp; Instant Receipt
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setWalkinOpen(false)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#07152D] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWalkin} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto bg-[#F4F8FD] p-5 sm:p-7 space-y-5">
                {walkinError && (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 font-bold">
                    {walkinError}
                  </div>
                )}

                {/* Section 1: Service Information */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
                  <div className="border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-extrabold text-[#07152D]">1. Service &amp; Scheme Selection</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Choose category and exact government service or welfare scheme for walk-in entry.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Filter Category (12 Services)
                      </label>
                      <select
                        value={selectedWalkinCategory}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          setSelectedWalkinCategory(nextCat);
                          const matched =
                            nextCat === "all"
                              ? liveServices
                              : walkinCategoryGroups.find((g) => g.id === nextCat)?.items || liveServices;
                          if (matched[0]) {
                            setWalkinForm((f) => ({ ...f, serviceSlug: matched[0].slug }));
                          }
                        }}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        <option value="all">All 12 Service Categories</option>
                        {walkinCategoryGroups.map((grp) => (
                          <option key={grp.id} value={grp.id}>
                            {grp.num}. {grp.title_en} ({grp.items.length})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Service / Welfare Scheme *
                      </label>
                      <select
                        value={walkinForm.serviceSlug}
                        onChange={(e) => setWalkinForm({ ...walkinForm, serviceSlug: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        {selectedWalkinCategory === "all" ? (
                          <>
                            <optgroup label={`Government Services (${serviceOnlyList.length})`}>
                              {serviceOnlyList.map((s) => (
                                <option key={s.slug} value={s.slug}>
                                  {s.title_en}
                                </option>
                              ))}
                            </optgroup>
                            {schemeOnlyList.length > 0 && (
                              <optgroup label={`Government Welfare Schemes (${schemeOnlyList.length})`}>
                                {schemeOnlyList.map((s) => (
                                  <option key={s.slug} value={s.slug}>
                                    ★ {s.title_en}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        ) : (
                          (walkinCategoryGroups.find((g) => g.id === selectedWalkinCategory)?.items || liveServices).map(
                            (s) => (
                              <option key={s.slug} value={s.slug}>
                                {s.service_type === "scheme" ? `★ ${s.title_en}` : s.title_en}
                              </option>
                            )
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  {selectedWalkinService && (
                    <div
                      className={`p-4 rounded-xl border space-y-2 ${
                        selectedWalkinService.service_type === "scheme"
                          ? "bg-amber-50/70 border-amber-200"
                          : "bg-[#EAF3FF]/70 border-blue-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#07152D]">
                        <span className="inline-flex items-center gap-1.5">
                          {selectedWalkinService.service_type === "scheme" ? (
                            <Gift className="w-4 h-4 text-[#D97706]" />
                          ) : (
                            <FileCheck2 className="w-4 h-4 text-[#0066CC]" />
                          )}
                          <span>{selectedWalkinService.title_en}</span>
                          {selectedWalkinService.service_type === "scheme" && (
                            <span className="px-2 py-0.5 rounded bg-[#D97706] text-white text-[10px] font-extrabold uppercase">
                              Scheme
                            </span>
                          )}
                        </span>
                        <span className="text-emerald-700 font-extrabold">
                          {selectedWalkinService.fee_en ||
                            (selectedWalkinService.fee_amount === 0
                              ? "Free"
                              : `₹${selectedWalkinService.fee_amount}`)}
                        </span>
                      </div>
                      {selectedWalkinService.service_type === "scheme" &&
                        selectedWalkinService.eligibility_en?.length > 0 && (
                          <div className="text-xs text-amber-950 font-semibold">
                            Eligibility check: {selectedWalkinService.eligibility_en.slice(0, 2).join(" • ")}
                          </div>
                        )}
                      {selectedWalkinService.required_documents?.length > 0 && (
                        <div className="text-xs text-slate-700">
                          Originals to check:{" "}
                          {selectedWalkinService.required_documents
                            .slice(0, 4)
                            .map((d) => d.name_en)
                            .join(", ")}
                          {selectedWalkinService.required_documents.length > 4 ? "..." : ""}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 2: Citizen Information */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
                  <div className="border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-extrabold text-[#07152D]">2. Citizen Information</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Customer Name *</label>
                      <input
                        type="text"
                        required
                        value={walkinForm.customerName}
                        onChange={(e) => setWalkinForm({ ...walkinForm, customerName: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                        placeholder="Walk-in customer name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Mobile *</label>
                      <input
                        type="tel"
                        required
                        pattern="[6-9][0-9]{9}"
                        value={walkinForm.customerPhone}
                        onChange={(e) => setWalkinForm({ ...walkinForm, customerPhone: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                        placeholder="Enter 10-digit mobile number"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                      Counter Remarks / Verified Docs (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={250}
                      value={walkinForm.customerNotes}
                      onChange={(e) => setWalkinForm({ ...walkinForm, customerNotes: e.target.value })}
                      className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      placeholder="e.g. Aadhaar & Ration Card verified at counter"
                    />
                  </div>
                </div>

                {/* Section 3: Booking & Desk Schedule */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4">
                  <div className="border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-extrabold text-[#07152D]">3. Counter &amp; Time Slot Assignment</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Booking Mode</label>
                      <select
                        value={walkinForm.mode}
                        onChange={(e) => {
                          const nextMode = e.target.value as "offline" | "online";
                          const prefix = nextMode === "online" ? "V" : "C";
                          const taken = walkinAvailability.occupiedNumsBySlot.get(walkinForm.timeSlot) || new Set<string>();
                          const pool = Array.from({ length: walkinAvailability.maxCounters }, (_, i) => `${prefix}${i + 1}`);
                          const nextFreeSeat =
                            pool.find((s) => {
                              const m = s.match(/(\d+)/);
                              return !taken.has(m ? m[1] : s);
                            }) || pool[0]!;
                          setWalkinForm({
                            ...walkinForm,
                            mode: nextMode,
                            seatLabel: nextFreeSeat,
                          });
                        }}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        <option value="offline">Offline Walk-In Counter</option>
                        <option value="online">Online Assisted Desk</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Counter Seat (Open Only)</label>
                      <select
                        value={walkinForm.seatLabel}
                        disabled={walkinAvailability.availableSeats.length === 0}
                        onChange={(e) => setWalkinForm({ ...walkinForm, seatLabel: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15 disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {walkinAvailability.availableSeats.length === 0 ? (
                          <option value="">No free counters in this slot</option>
                        ) : (
                          walkinAvailability.availableSeats.map((seat) => (
                            <option key={seat} value={seat}>
                              {seat}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Date</label>
                      <input
                        type="date"
                        min={todayString()}
                        value={walkinForm.bookingDate}
                        onChange={(e) => {
                          const nextDate = e.target.value;
                          const effective = getEffectiveCenterSlotGroups(center).flatMap((g) => g.slots);
                          const nowIst = getNowIST();
                          const prefix = walkinForm.mode === "online" ? "V" : "C";
                          const pool = Array.from({ length: walkinAvailability.maxCounters }, (_, i) => `${prefix}${i + 1}`);
                          const takenMap = new Map<string, Set<string>>();
                          for (const b of bookings) {
                            if (
                              b.bookingDate === nextDate &&
                              b.status !== "cancelled" &&
                              b.status !== "rejected" &&
                              b.status !== "no_show"
                            ) {
                              const m = b.seatLabel?.match(/(\d+)/);
                              const num = m ? m[1] : b.seatLabel;
                              if (!takenMap.has(b.timeSlot)) takenMap.set(b.timeSlot, new Set());
                              takenMap.get(b.timeSlot)!.add(num);
                            }
                          }
                          const firstOpenSlot =
                            effective.find((s) => {
                              if (isTimeSlotPassedIST(nextDate, s, nowIst)) return false;
                              const t = takenMap.get(s);
                              return !t || t.size < walkinAvailability.maxCounters;
                            }) || "";
                          const takenForFirst = firstOpenSlot ? takenMap.get(firstOpenSlot) || new Set<string>() : new Set<string>();
                          const firstSeat =
                            pool.find((s) => {
                              const m = s.match(/(\d+)/);
                              return !takenForFirst.has(m ? m[1] : s);
                            }) || pool[0]!;
                          setWalkinForm({
                            ...walkinForm,
                            bookingDate: nextDate,
                            timeSlot: firstOpenSlot,
                            seatLabel: firstSeat,
                          });
                        }}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Time Slot (Open Only)</label>
                      <select
                        value={walkinForm.timeSlot}
                        disabled={walkinAvailability.availableSlots.length === 0}
                        onChange={(e) => {
                          const nextSlot = e.target.value;
                          const taken = walkinAvailability.occupiedNumsBySlot.get(nextSlot) || new Set<string>();
                          const prefix = walkinForm.mode === "online" ? "V" : "C";
                          const pool = Array.from({ length: walkinAvailability.maxCounters }, (_, i) => `${prefix}${i + 1}`);
                          const nextFreeSeat =
                            pool.find((s) => {
                              const m = s.match(/(\d+)/);
                              return !taken.has(m ? m[1] : s);
                            }) || "";
                          setWalkinForm({
                            ...walkinForm,
                            timeSlot: nextSlot,
                            seatLabel: nextFreeSeat,
                          });
                        }}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15 disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {walkinAvailability.availableSlots.length === 0 ? (
                          <option value="">All slots booked/closed for this date</option>
                        ) : (
                          walkinAvailability.availableSlots.map((slot) => {
                            const freeCount =
                              walkinAvailability.maxCounters -
                              (walkinAvailability.occupiedNumsBySlot.get(slot)?.size || 0);
                            return (
                              <option key={slot} value={slot}>
                                {slot} ({freeCount} open)
                              </option>
                            );
                          })
                        )}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F4F8FD] border border-slate-200 text-sm font-semibold text-[#172B4D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={walkinForm.autoCheckIn}
                      onChange={(e) => setWalkinForm({ ...walkinForm, autoCheckIn: e.target.checked })}
                      className="w-5 h-5 mt-0.5 rounded accent-[#0066CC] shrink-0"
                    />
                    <span>Customer is already present (Auto Check-In &amp; Start Wait Timer)</span>
                  </label>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 px-5 sm:px-7 py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 shrink-0">
                <Button type="button" variant="outline" onClick={() => setWalkinOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={walkinSubmitting || !walkinForm.timeSlot || !walkinForm.seatLabel}
                  className="min-w-[260px]"
                >
                  {walkinSubmitting ? "Submitting & Issuing Receipt..." : "Submit Application & Generate Receipt →"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Instant Printable Official Citizen Receipt Modal */}
      {receiptBooking && (
        <div
          className="fixed inset-0 z-50 bg-[#07152D]/80 backdrop-blur-sm flex items-start sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl min-h-[100dvh] sm:min-h-0 bg-[#F4F8FD] sm:bg-transparent sm:my-auto flex flex-col">
            <div className="sticky top-0 z-10 bg-white sm:bg-transparent border-b sm:border-0 border-slate-200 px-4 py-3 sm:px-0 sm:py-0 sm:mb-2 flex items-center justify-between sm:justify-end">
              <span className="sm:hidden text-sm font-extrabold text-[#07152D]">
                Official Citizen Receipt
              </span>
              <button
                type="button"
                onClick={() => setReceiptBooking(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 sm:bg-white hover:bg-slate-200 sm:hover:bg-white text-[#07152D] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
              >
                <X className="w-4 h-4" />
                <span>Close Receipt</span>
              </button>
            </div>
            <div className="p-3 sm:p-0">
              <BookingSuccessScreen
                booking={receiptBooking}
                center={publicCenterForReceipt}
                service={receiptService}
                language="en"
                onBookAnother={() => {
                  setReceiptBooking(null);
                  openWalkinForService(receiptService || undefined);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
