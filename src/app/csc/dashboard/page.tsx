"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CscBooking, CscCenter, SLOT_TIME_GROUPS } from "@/types/csc";
import { GovernmentService } from "@/types/service";
import { SERVICES_DATA } from "@/lib/data/services";
import { Button } from "@/components/ui/Button";
import {
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  Laptop,
  LogOut,
  MapPin,
  PhoneCall,
  Play,
  Plus,
  RefreshCw,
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
  const [liveServices, setLiveServices] = useState<
    Array<Pick<GovernmentService, "slug" | "title_en" | "title_ta">>
  >(() => SERVICES_DATA);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<
    "all" | "pending_approval" | "approved" | "queue" | "online" | "offline" | "history"
  >("all");
  const [nowMs, setNowMs] = useState(Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState("");

  // Walk-in offline booking modal state
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [walkinForm, setWalkinForm] = useState({
    serviceSlug: SERVICES_DATA[0]?.slug || "income-certificate",
    customerName: "",
    customerPhone: "",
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

  // Sync live Admin-published services & schemes for Walk-In counter registration
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/public/services?pageSize=200", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
      fetch("/api/public/schemes", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
    ]).then(([svcJson, schJson]) => {
      if (!active) return;
      const merged: Array<Pick<GovernmentService, "slug" | "title_en" | "title_ta">> = [];
      const seen = new Set<string>();
      for (const list of [svcJson?.data, schJson?.data]) {
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          if (item?.slug && item?.title_en && !seen.has(item.slug)) {
            seen.add(item.slug);
            merged.push({
              slug: item.slug,
              title_en: item.title_en,
              title_ta: item.title_ta || item.title_en,
            });
          }
        }
      }
      if (merged.length > 0) setLiveServices(merged);
    });
    return () => {
      active = false;
    };
  }, []);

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
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalkinError("");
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
      setBookings((prev) => [json.data, ...prev]);
      setWalkinOpen(false);
      setWalkinForm((f) => ({ ...f, customerName: "", customerPhone: "" }));
      setActionMsg(`Offline walk-in ticket ${json.data.ticketCode} added & synced with slot grid!`);
    } catch {
      setWalkinError("Network error recording walk-in.");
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

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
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
  }, [bookings, filterTab]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm font-bold text-slate-600">
        Loading CSC Partner Panel...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top CSC Partner Header */}
      <header className="bg-[#07152D] text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image
              src={center?.photoUrl || "/assets/icon-192x192.png"}
              alt={center?.centerName || "CSC Center"}
              width={44}
              height={44}
              unoptimized
              className="w-11 h-11 rounded-xl object-cover border border-amber-400/50 bg-white/10"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base">{center?.centerName}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {center?.cscCode} • Approved
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFB800] text-[#050505]">
                  FREE Partner (₹0)
                </span>
              </div>
              <div className="text-[11px] text-blue-200">
                {center?.district} • 📞 {center?.phone} • {center?.countersCount} Counters
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterTab("pending_approval")}
              title="New Slot Notifications"
              className="relative px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Bell className={`w-4 h-4 ${stats.pending > 0 ? "text-[#FFB800] animate-pulse" : "text-blue-200"}`} />
              <span>Alerts</span>
              {stats.pending > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                  {stats.pending}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#FFB800]" />
              <span>Center Photo & Info</span>
            </button>
            <Button
              type="button"
              size="sm"
              onClick={() => setWalkinOpen(true)}
              className="rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] font-extrabold text-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Offline Walk-In</span>
            </Button>
            <Link
              href="/book"
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              Public Slot View
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1">
        {/* Live Customer Booking Notification Alert Banner */}
        {stats.pending > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-950 font-extrabold text-xs sm:text-sm">
                <Bell className="w-4 h-4 text-amber-600 animate-bounce" />
                <span>
                  {stats.pending} New Customer Slot Request{stats.pending > 1 ? "s" : ""} Waiting for Your Approval!
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFilterTab("pending_approval")}
                className="text-xs font-extrabold text-[#0066CC] hover:underline"
              >
                View All Pending →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {bookings
                .filter((b) => b.status === "pending_approval")
                .slice(0, 4)
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 truncate">
                        {b.customerName} ({b.ticketCode})
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {b.serviceTitle_en} • {b.bookingDate} {b.timeSlot} ({b.seatLabel} • {b.mode.toUpperCase()})
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleAction(b.id, "approve")}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleAction(b.id, "reject")}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Center Info Card (Photo, Address, Mobile, Location) */}
        {center && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3.5 min-w-0">
              <Image
                src={center.photoUrl || "/assets/icon-192x192.png"}
                alt={center.centerName}
                width={64}
                height={64}
                unoptimized
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="font-extrabold text-sm text-slate-900 truncate">{center.centerName}</div>
                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
                  <span className="truncate">{center.address}, {center.district} – {center.pincode}</span>
                </div>
                <div className="text-xs text-slate-700 font-semibold flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600" /> {center.phone}
                  </span>
                  <span>🕒 {center.openTime} – {center.closeTime}</span>
                  {center.mapUrl && (
                    <a href={center.mapUrl} target="_blank" rel="noopener noreferrer" className="text-[#0066CC] hover:underline">
                      Map Link →
                    </a>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-800 shrink-0"
            >
              Update Photo / Location / Mobile
            </button>
          </div>
        )}

        {actionMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between">
            <span>{actionMsg}</span>
            <button type="button" onClick={() => setActionMsg("")}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm">
            <div className="text-[11px] font-bold text-amber-700">Pending Approval</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.pending}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-blue-200 shadow-sm">
            <div className="text-[11px] font-bold text-[#0066CC]">Approved Slots</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.approved}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-purple-200 shadow-sm">
            <div className="text-[11px] font-bold text-purple-700">Live Queue Now</div>
            <div className="text-2xl font-black text-purple-900 mt-1">{stats.waiting}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-sm">
            <div className="text-[11px] font-bold text-emerald-700">Completed</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.completed}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-indigo-200 shadow-sm">
            <div className="text-[11px] font-bold text-indigo-700 flex items-center gap-1">
              <Laptop className="w-3.5 h-3.5" /> Online Customer Bookings
            </div>
            <div className="text-2xl font-black text-indigo-950 mt-1">{stats.online}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Offline Walk-In Slots
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.offline}</div>
          </div>
        </div>

        {/* Dual Mode Overview Banner for CSC Center */}
        <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-slate-50 border border-indigo-200/80 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <Laptop className="w-4 h-4 text-[#0066CC] shrink-0" />
            <span>
              <strong>Unified CSC Queue:</strong> Manage both <strong>Online Customer Slots</strong> (booked from website) and <strong>Offline Walk-In Counter Customers</strong> together in one dashboard.
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">Online: {stats.online}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">Offline: {stats.offline}</span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: `All Bookings — Online + Offline (${bookings.length})` },
              { id: "online", label: `Online Bookings (${stats.online})` },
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
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  filterTab === tab.id
                    ? "bg-[#07152D] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Bookings & Live Queue Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                <tr>
                  <th className="px-4 py-3">Ticket / Citizen</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Slot & Seat</th>
                  <th className="px-4 py-3">Mode / Source</th>
                  <th className="px-4 py-3">Status & Live Wait Time</th>
                  <th className="px-4 py-3 text-right">Actions (Approve / Reject / Queue)</th>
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
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-[#0066CC]">{b.ticketCode}</div>
                        <div className="font-bold text-slate-900">{b.customerName}</div>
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
                          {b.timeSlot} • <strong className="text-[#07152D]">Seat {b.seatLabel}</strong>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            b.mode === "online"
                              ? "bg-indigo-50 text-indigo-800 border border-indigo-200"
                              : "bg-amber-50 text-amber-900 border border-amber-200"
                          }`}
                        >
                          {b.mode === "online" ? "ONLINE" : "OFFLINE"}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {b.bookingSource === "offline_walkin" ? "Offline Walk-In / Desk" : "Customer Online"}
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
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                        {b.status === "pending_approval" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "approve")}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAction(b.id, "reject")}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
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
                              className="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Check-In (Start Wait)</span>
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
                              className="px-2.5 py-1.5 rounded-lg bg-[#0066CC] hover:bg-[#004D99] text-white font-bold text-[11px] inline-flex items-center gap-1"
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
                            <span>Mark Completed</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* CSC Profile / Photo / Location Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div className="bg-[#07152D] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <Building2 className="w-4 h-4 text-[#FFB800]" />
                <span>CSC Center Profile, Photo & Location</span>
              </div>
              <button type="button" onClick={() => setProfileOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-6 space-y-3 text-xs">
              {profileError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold">
                  {profileError}
                </div>
              )}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <Image
                  src={profileForm.photoUrl || "/assets/icon-192x192.png"}
                  alt="Preview"
                  width={56}
                  height={56}
                  unoptimized
                  className="w-14 h-14 rounded-xl object-cover border border-slate-300"
                />
                <div className="flex-1 space-y-1">
                  <label className="block font-bold text-slate-700">Center Photo (Upload or URL)</label>
                  <input
                    type="text"
                    value={profileForm.photoUrl}
                    onChange={(e) => setProfileForm({ ...profileForm, photoUrl: e.target.value })}
                    placeholder="https://... or upload image below"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300"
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
                    className="text-[11px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Center Name *</label>
                  <input
                    required
                    value={profileForm.centerName}
                    onChange={(e) => setProfileForm({ ...profileForm, centerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    required
                    pattern="[6-9][0-9]{9}"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">District *</label>
                  <input
                    required
                    value={profileForm.district}
                    onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pincode *</label>
                  <input
                    required
                    pattern="[0-9]{6}"
                    value={profileForm.pincode}
                    onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Address *</label>
                <input
                  required
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Landmark</label>
                  <input
                    value={profileForm.landmark}
                    onChange={(e) => setProfileForm({ ...profileForm, landmark: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Open Time</label>
                  <input
                    value={profileForm.openTime}
                    onChange={(e) => setProfileForm({ ...profileForm, openTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Close Time</label>
                  <input
                    value={profileForm.closeTime}
                    onChange={(e) => setProfileForm({ ...profileForm, closeTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#EAF3FF]/60 border border-blue-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Service Desks (1–6)</label>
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Appointment Duration</label>
                  <select
                    value={profileForm.slotDurationMinutes}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        slotDurationMinutes: Number(e.target.value) || 30,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    {[15, 20, 30, 45, 60].map((m) => (
                      <option key={m} value={m}>
                        {m} minutes per slot
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-2">
                  <label className="block font-bold text-slate-700">Block Holidays / Closed Dates</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={newHolidayDate}
                      onChange={(e) => setNewHolidayDate(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white"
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
                      className="px-3 py-1.5 rounded-xl bg-[#07152D] text-white font-bold"
                    >
                      Block Date
                    </button>
                  </div>
                  {profileForm.blockedDates.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {profileForm.blockedDates.map((d) => (
                        <span
                          key={d}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-800 font-bold"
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
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Google Maps Location URL</label>
                <input
                  type="url"
                  value={profileForm.mapUrl}
                  onChange={(e) => setProfileForm({ ...profileForm, mapUrl: e.target.value })}
                  placeholder="https://maps.google.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <Button type="submit" disabled={profileSaving} className="w-full rounded-xl py-2.5 bg-[#07152D] text-white font-bold">
                {profileSaving ? "Saving Profile..." : "Save Center Photo, Address & Mobile"}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Offline Walk-In Booking Modal */}
      {walkinOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#07152D] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <Building2 className="w-4 h-4 text-[#FFB800]" />
                <span>Record Walk-In / Offline Booking</span>
              </div>
              <button type="button" onClick={() => setWalkinOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateWalkin} className="p-6 space-y-3.5 text-xs">
              {walkinError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold">
                  {walkinError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Service *</label>
                <select
                  value={walkinForm.serviceSlug}
                  onChange={(e) => setWalkinForm({ ...walkinForm, serviceSlug: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {liveServices.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.title_en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={walkinForm.customerName}
                    onChange={(e) => setWalkinForm({ ...walkinForm, customerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    placeholder="Walk-in customer name"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile *</label>
                  <input
                    type="tel"
                    required
                    pattern="[6-9][0-9]{9}"
                    value={walkinForm.customerPhone}
                    onChange={(e) => setWalkinForm({ ...walkinForm, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    placeholder="9876543210"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Booking Mode</label>
                  <select
                    value={walkinForm.mode}
                    onChange={(e) => {
                      const nextMode = e.target.value as "offline" | "online";
                      setWalkinForm({
                        ...walkinForm,
                        mode: nextMode,
                        seatLabel: nextMode === "online" ? "V1" : "C1",
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value="offline">Offline Walk-In Counter</option>
                    <option value="online">Online Assisted Desk</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Counter Seat</label>
                  <select
                    value={walkinForm.seatLabel}
                    onChange={(e) => setWalkinForm({ ...walkinForm, seatLabel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    {(walkinForm.mode === "online" ? ["V1", "V2", "V3", "V4"] : ["C1", "C2", "C3", "C4"]).map((seat) => (
                      <option key={seat} value={seat}>
                        {seat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={walkinForm.bookingDate}
                    onChange={(e) => setWalkinForm({ ...walkinForm, bookingDate: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Time Slot</label>
                  <select
                    value={walkinForm.timeSlot}
                    onChange={(e) => setWalkinForm({ ...walkinForm, timeSlot: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    {SLOT_TIME_GROUPS.flatMap((g) => g.slots).map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-800 pt-1">
                <input
                  type="checkbox"
                  checked={walkinForm.autoCheckIn}
                  onChange={(e) => setWalkinForm({ ...walkinForm, autoCheckIn: e.target.checked })}
                />
                <span>Customer is already present (Auto Check-In & Start Wait Timer)</span>
              </label>
              <Button type="submit" className="w-full rounded-xl py-2.5 bg-[#07152D] text-white font-bold">
                Save Walk-In & Block Slot
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
