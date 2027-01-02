"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { CscBooking, CscCenter, CscQueueAnalytics } from "@/types/csc";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

type AdminCenter = Omit<CscCenter, "passwordHash">;

function formatLiveWait(checkedInAt: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(checkedInAt).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins >= 60) {
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  }
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export default function AdminCscGovernancePage() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [centers, setCenters] = useState<AdminCenter[]>([]);
  const [bookings, setBookings] = useState<CscBooking[]>([]);
  const [analytics, setAnalytics] = useState<CscQueueAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending_approval" | "approved" | "rejected">("all");
  const [nowMs, setNowMs] = useState(Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminCenter | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  // Booking Governance Filters
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingDateFilter, setBookingDateFilter] = useState("");
  const [bookingDistrictFilter, setBookingDistrictFilter] = useState("all");
  const [bookingCenterFilter, setBookingCenterFilter] = useState("all");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");

  const loadCscGovernance = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/csc", { cache: "no-store" });
      const json = await res.json();
      if (json?.success && json.data) {
        setCenters(json.data.centers || []);
        setBookings(json.data.bookings || []);
        setAnalytics(json.data.queueAnalytics || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCscGovernance();
  }, [loadCscGovernance]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const handleCenterApproval = async (
    centerId: string,
    status: "approved" | "rejected" | "suspended"
  ) => {
    let reason: string | undefined;
    if (status !== "approved") {
      reason =
        window.prompt(`Enter reason for ${status}:`) ||
        `Marked ${status} by MAKKAL AI Administrator.`;
    }
    setBusyId(centerId);
    setFeedbackMsg("");
    try {
      const res = await fetch("/api/admin/csc", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ centerId, status, reason }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        setCenters((prev) => prev.map((c) => (c.id === centerId ? json.data : c)));
        setFeedbackMsg(`CSC Center "${json.data.centerName}" updated to ${status.toUpperCase()}.`);
        notifyAdminCatalogUpdated("csc");
        loadCscGovernance();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminBookingAction = async (
    booking: CscBooking,
    action: "approve" | "complete" | "cancel"
  ) => {
    let reason: string | undefined;
    if (action === "cancel") {
      reason = window.prompt("Admin cancellation / dispute note:") || "Cancelled by Admin.";
    }
    setBusyId(booking.id);
    setFeedbackMsg("");
    try {
      const res = await fetch("/api/admin/csc", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          centerId: booking.centerId,
          action,
          reason,
        }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        setFeedbackMsg(json.message || `Booking ${booking.ticketCode} updated.`);
        notifyAdminCatalogUpdated("csc");
        loadCscGovernance();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteCenter = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    setFeedbackMsg("");
    try {
      const res = await fetch("/api/admin/csc", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          centerId: target.id,
          reason: deleteReason.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        setCenters((prev) => prev.filter((c) => c.id !== target.id));
        setBookings((prev) => prev.filter((b) => b.centerId !== target.id));
        setFeedbackMsg(
          json.message || `CSC Center "${target.centerName}" deleted permanently.`
        );
        setDeleteTarget(null);
        setDeleteReason("");
        notifyAdminCatalogUpdated("csc");
        loadCscGovernance();
      } else {
        setFeedbackMsg(json?.message || "Failed to delete CSC center.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBooking = async (booking: CscBooking) => {
    const ok = window.confirm(
      `Permanently delete booking ${booking.ticketCode} (${booking.customerName} • ${booking.bookingDate} ${booking.timeSlot})?`
    );
    if (!ok) return;
    setBusyId(booking.id);
    setFeedbackMsg("");
    try {
      const res = await fetch("/api/admin/csc", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          reason: "Removed test/stale booking by Admin.",
        }),
      });
      const json = await res.json();
      if (json?.success) {
        setBookings((prev) => prev.filter((b) => b.id !== booking.id));
        setFeedbackMsg(json.message || `Booking ${booking.ticketCode} deleted.`);
        notifyAdminCatalogUpdated("csc");
        loadCscGovernance();
      } else {
        setFeedbackMsg(json?.message || "Failed to delete booking.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  }, []);

  const bookingKpis = useMemo(() => {
    return {
      total: bookings.length,
      today: bookings.filter((b) => b.bookingDate === todayStr).length,
      pending: bookings.filter((b) => b.status === "pending_approval").length,
      confirmed: bookings.filter(
        (b) => b.status === "approved" || b.status === "checked_in" || b.status === "in_progress"
      ).length,
      completed: bookings.filter((b) => b.status === "completed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled" || b.status === "rejected").length,
    };
  }, [bookings, todayStr]);

  const districts = useMemo(() => {
    const s = new Set<string>();
    bookings.forEach((b) => s.add(b.district));
    return ["all", ...Array.from(s)];
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingDateFilter && b.bookingDate !== bookingDateFilter) return false;
      if (bookingDistrictFilter !== "all" && b.district !== bookingDistrictFilter) return false;
      if (bookingCenterFilter !== "all" && b.centerId !== bookingCenterFilter) return false;
      if (bookingStatusFilter !== "all" && b.status !== bookingStatusFilter) return false;
      if (q) {
        const hay = `${b.ticketCode} ${b.customerName} ${b.serviceTitle_en} ${b.centerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    bookings,
    bookingSearch,
    bookingDateFilter,
    bookingDistrictFilter,
    bookingCenterFilter,
    bookingStatusFilter,
  ]);

  const filteredCenters = centers.filter((c) =>
    statusFilter === "all" ? true : c.approvalStatus === statusFilter
  );

  return (
    <div className="flex h-screen bg-[#F4F7FB] overflow-hidden">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 w-64">
            <AdminSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <AdminHeader
          title="CSC Centers, Bookings & Live Queue Governance"
          subtitle="Manage CSC partner approvals, all appointments, booking disputes, and live wait timers"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {feedbackMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
              {feedbackMsg}
            </div>
          )}

          {/* Clean DPI Blue CSC Governance Header Card */}
          <div className="rounded-2xl bg-gradient-to-r from-[#0B3A75] via-[#00529B] to-[#005FB8] text-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10.5px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>CSC Partner Governance &amp; Live Queue Monitor</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                Approved e-Sevai CSC Network &amp; Citizen Appointment Oversight
              </h2>
            </div>
            <div className="text-xs font-bold bg-white/15 border border-white/20 px-4 py-2 rounded-xl shrink-0">
              {centers.length} Centers • {bookingKpis.total} Total Bookings
            </div>
          </div>

          {/* 6 Requested Appointment KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="text-[11px] font-bold text-slate-600">Total Appointments</div>
              <div className="text-2xl font-black text-[#0B2D55] mt-1">{bookingKpis.total}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-blue-200 shadow-2xs">
              <div className="text-[11px] font-bold text-[#00529B]">Today&apos;s Appointments</div>
              <div className="text-2xl font-black text-[#0B2D55] mt-1">{bookingKpis.today}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs">
              <div className="text-[11px] font-bold text-amber-700">Pending Approvals</div>
              <div className="text-2xl font-black text-[#0B2D55] mt-1">{bookingKpis.pending}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-indigo-200 shadow-2xs">
              <div className="text-[11px] font-bold text-indigo-700">Confirmed / Active</div>
              <div className="text-2xl font-black text-indigo-900 mt-1">{bookingKpis.confirmed}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs">
              <div className="text-[11px] font-bold text-[#16A36A]">Completed</div>
              <div className="text-2xl font-black text-emerald-900 mt-1">{bookingKpis.completed}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs">
              <div className="text-[11px] font-bold text-[#DC4545]">Cancelled / Rejected</div>
              <div className="text-2xl font-black text-rose-900 mt-1">{bookingKpis.cancelled}</div>
            </div>
          </div>

          {/* LIVE CUSTOMER WAIT DURATION TABLE */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#00529B] text-white">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#FFB800]" />
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold">
                    Live Customer Presence & Wait Duration Monitor
                  </h2>
                  <p className="text-[11px] text-blue-200">
                    Waiting Now: {analytics?.waitingCustomersCount ?? 0} • In Service:{" "}
                    {analytics?.inProgressCustomersCount ?? 0} • Avg/Max Wait:{" "}
                    {analytics?.avgWaitMinutes ?? 0}m / {analytics?.maxCurrentWaitMinutes ?? 0}m
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={loadCscGovernance}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                  <tr>
                    <th className="px-4 py-3">Customer & Ticket</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">CSC Center</th>
                    <th className="px-4 py-3">Mode / Source</th>
                    <th className="px-4 py-3">Checked-In At</th>
                    <th className="px-4 py-3">Waiting / Active Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        Loading live customer wait queue...
                      </td>
                    </tr>
                  ) : !analytics?.liveQueue?.length ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No customers are currently waiting in queue.
                      </td>
                    </tr>
                  ) : (
                    analytics.liveQueue.map((item) => {
                      const mins = Math.max(
                        0,
                        Math.floor((nowMs - new Date(item.checkedInAt).getTime()) / 60_000)
                      );
                      const waitBadge =
                        mins >= 20
                          ? "bg-rose-100 text-rose-800 border-rose-300"
                          : mins >= 10
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : "bg-emerald-100 text-emerald-800 border-emerald-300";

                      return (
                        <tr key={item.bookingId} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-extrabold text-slate-900">{item.customerName}</div>
                            <div className="text-[11px] font-bold text-[#1267C5]">{item.ticketCode}</div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {item.serviceTitle_en}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{item.centerName}</div>
                            <div className="text-[11px] text-slate-500">
                              {item.district} • Slot {item.timeSlot} ({item.seatLabel})
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded bg-slate-100 font-bold uppercase text-[10px]">
                              {item.mode}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {item.bookingSource === "offline_walkin" ? "Offline Walk-In" : "Online Booking"}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {new Date(item.checkedInAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold ${waitBadge}`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>{formatLiveWait(item.checkedInAt, nowMs)}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* ALL APPOINTMENTS & DISPUTE GOVERNANCE */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#1267C5]" />
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    All Appointments & Dispute Governance
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Search by Booking ID, filter by date, district, CSC centre, service or status
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Booking ID, name, service..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <input
                  type="date"
                  value={bookingDateFilter}
                  onChange={(e) => setBookingDateFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200"
                />
                <select
                  value={bookingDistrictFilter}
                  onChange={(e) => setBookingDistrictFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d === "all" ? "All Districts" : d}
                    </option>
                  ))}
                </select>
                <select
                  value={bookingCenterFilter}
                  onChange={(e) => setBookingCenterFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="all">All CSC Centres</option>
                  {centers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.centerName}
                    </option>
                  ))}
                </select>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending_approval">Pending Approval</option>
                  <option value="approved">Confirmed</option>
                  <option value="checked_in">Checked-In</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                  <tr>
                    <th className="px-4 py-3">Booking ID & Citizen</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">CSC Centre</th>
                    <th className="px-4 py-3">Date / Desk</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Dispute Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        No bookings match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.slice(0, 50).map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-extrabold text-[#1267C5]">{b.ticketCode}</div>
                          <div className="font-bold text-slate-900">{b.customerName}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{b.serviceTitle_en}</td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{b.centerName}</div>
                          <div className="text-[11px] text-slate-500">{b.district}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">
                            {b.bookingDate} • {b.timeSlot}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Desk {b.seatLabel} ({b.mode})
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 font-bold text-[10px] uppercase">
                            {b.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                          {b.status === "pending_approval" && (
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAdminBookingAction(b, "approve")}
                              className="px-2.5 py-1 rounded-lg bg-[#1267C5] text-white font-bold text-[11px]"
                            >
                              Approve
                            </button>
                          )}
                          {(b.status === "approved" || b.status === "checked_in" || b.status === "in_progress") && (
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAdminBookingAction(b, "complete")}
                              className="px-2.5 py-1 rounded-lg bg-[#16A36A] text-white font-bold text-[11px]"
                            >
                              Complete
                            </button>
                          )}
                          {b.status !== "cancelled" && b.status !== "completed" && b.status !== "rejected" && (
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() => handleAdminBookingAction(b, "cancel")}
                              className="px-2.5 py-1 rounded-lg bg-[#DC4545] text-white font-bold text-[11px]"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => handleDeleteBooking(b)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] inline-flex items-center gap-1"
                            title="Delete Booking"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* CSC PARTNER LOGIN APPROVAL QUEUE */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#1267C5]" />
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    CSC Partner Registrations & Approvals
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Pending: {analytics?.pendingCenters ?? 0} • Approved: {analytics?.approvedCenters ?? 0}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "pending_approval", label: "Pending Approval" },
                  { id: "approved", label: "Approved" },
                  { id: "rejected", label: "Rejected" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      statusFilter === f.id
                        ? "bg-[#0B2D55] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                  <tr>
                    <th className="px-4 py-3">CSC Center & Code</th>
                    <th className="px-4 py-3">Owner & Contact</th>
                    <th className="px-4 py-3">District / Desks</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCenters.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-slate-900">{c.centerName}</div>
                        <div className="text-[11px] font-bold text-[#1267C5]">{c.cscCode}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-800">{c.ownerName}</div>
                        <div className="text-[11px] text-slate-500">
                          {c.email} • {c.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-800">
                          {c.district} ({c.pincode})
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.countersCount} Desks ({c.slotDurationMinutes || 30}m) • {c.supportsOnline ? "Online + " : ""}
                          {c.supportsOffline ? "Offline" : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                            c.approvalStatus === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : c.approvalStatus === "pending_approval"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {c.approvalStatus.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                        {c.approvalStatus !== "approved" && (
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleCenterApproval(c.id, "approved")}
                            className="px-3 py-1.5 rounded-lg bg-[#16A36A] hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Approve Login</span>
                          </button>
                        )}
                        {c.approvalStatus !== "rejected" && (
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleCenterApproval(c.id, "rejected")}
                            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => {
                            setDeleteTarget(c);
                            setDeleteReason("");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#DC4545] hover:bg-rose-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>

        <AdminFooter />
      </div>

      {/* Delete CSC Center Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (busyId) return;
          setDeleteTarget(null);
          setDeleteReason("");
        }}
        maxWidth="lg"
        badge="PERMANENT CSC REMOVAL"
        title="Delete CSC Center?"
        description="This permanently removes the CSC partner profile, login access, and associated slot bookings from both Admin and public portals."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2.5 w-full">
            <button
              type="button"
              disabled={Boolean(busyId)}
              onClick={() => {
                setDeleteTarget(null);
                setDeleteReason("");
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!deleteTarget || busyId === deleteTarget.id}
              onClick={handleConfirmDeleteCenter}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#DC4545] hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{busyId === deleteTarget?.id ? "Deleting..." : "Confirm Delete CSC"}</span>
            </button>
          </div>
        }
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs text-slate-700">
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-extrabold text-sm text-rose-950">
                  {deleteTarget.centerName} ({deleteTarget.cscCode})
                </div>
                <div className="text-rose-900">
                  {deleteTarget.district} – {deleteTarget.pincode} • Owner: {deleteTarget.ownerName}
                </div>
                <div className="font-bold text-rose-800 pt-1">
                  Linked bookings that will also be deleted:{" "}
                  {bookings.filter((b) => b.centerId === deleteTarget.id).length}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="delete-csc-reason" className="block font-bold text-slate-800">
                Audit Reason (Optional)
              </label>
              <input
                id="delete-csc-reason"
                type="text"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Duplicate test entry or center closed"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-500"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
