"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Button } from "@/components/ui/Button";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import {
  DAILY_UPDATE_CATEGORY_META,
  DailyUpdateCategory,
  DailyUpdateRecord,
} from "@/types/daily-update";
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";

const TN_DISTRICTS = [
  "All Tamil Nadu",
  "Chennai",
  "Coimbatore",
  "Madurai",
  "Tiruchirappalli",
  "Salem",
  "Tirunelveli",
  "Vellore",
  "Tiruvannamalai",
  "Erode",
  "Thanjavur",
  "Chengalpattu",
  "Kancheepuram",
  "Tiruppur",
  "Cuddalore",
  "Viluppuram",
  "Ranipet",
  "Kanniyakumari",
];

const EMPTY_FORM = {
  category: "daily_update" as DailyUpdateCategory,
  title_en: "",
  title_ta: "",
  summary_en: "",
  summary_ta: "",
  district: "All Tamil Nadu",
  deadlineDate: "",
  actionLabel_en: "Explore & Check Eligibility",
  actionLabel_ta: "விவரம் பார்க்க",
  actionUrl: "/services",
  isPinned: true,
  isPublished: true,
};

export default function AdminDailyUpdatesPage() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [items, setItems] = useState<DailyUpdateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<DailyUpdateCategory | "all">("all");
  const [bannerMsg, setBannerMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUpdates = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/daily-updates", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json?.success && Array.isArray(json.data)) {
        setItems(json.data);
      } else {
        setErrorMsg(json?.message || "Failed to load daily updates.");
      }
    } catch {
      setErrorMsg("Network error loading daily updates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUpdates();
  }, [loadUpdates]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrorMsg("");
    setModalOpen(true);
  };

  const openEditModal = (item: DailyUpdateRecord) => {
    setEditingId(item.id);
    setForm({
      category: item.category,
      title_en: item.title_en,
      title_ta: item.title_ta,
      summary_en: item.summary_en,
      summary_ta: item.summary_ta,
      district: item.district || "All Tamil Nadu",
      deadlineDate: item.deadlineDate || "",
      actionLabel_en: item.actionLabel_en || "",
      actionLabel_ta: item.actionLabel_ta || "",
      actionUrl: item.actionUrl || "",
      isPinned: Boolean(item.isPinned),
      isPublished: Boolean(item.isPublished),
    });
    setErrorMsg("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setBannerMsg("");
    try {
      const payload = {
        ...form,
        deadlineDate: form.deadlineDate.trim() || undefined,
        actionLabel_en: form.actionLabel_en.trim() || undefined,
        actionLabel_ta: form.actionLabel_ta.trim() || undefined,
        actionUrl: form.actionUrl.trim() || undefined,
      };
      const url = editingId
        ? `/api/admin/daily-updates/${encodeURIComponent(editingId)}`
        : "/api/admin/daily-updates";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.message || "Could not save daily update.");
        return;
      }

      if (editingId) {
        setItems((prev) => prev.map((x) => (x.id === editingId ? json.data : x)));
        setBannerMsg("Daily update edited & permanently saved.");
      } else {
        setItems((prev) => [json.data, ...prev]);
        setBannerMsg("New daily update published! It stays live until you edit or delete it.");
      }
      notifyAdminCatalogUpdated("updates");
      setModalOpen(false);
    } catch {
      setErrorMsg("Network error saving update.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    id: string,
    patch: Partial<Pick<DailyUpdateRecord, "isPinned" | "isPublished">>
  ) => {
    setBusyId(id);
    setBannerMsg("");
    try {
      const res = await fetch(`/api/admin/daily-updates/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (res.ok && json?.success && json.data) {
        setItems((prev) => prev.map((x) => (x.id === id ? json.data : x)));
        notifyAdminCatalogUpdated("updates");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: DailyUpdateRecord) => {
    const ok = window.confirm(`Permanently delete "${item.title_en}"?`);
    if (!ok) return;
    setBusyId(item.id);
    setBannerMsg("");
    try {
      const res = await fetch(`/api/admin/daily-updates/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
        notifyAdminCatalogUpdated("updates");
        setBannerMsg(`Deleted "${item.title_en}".`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const stats = useMemo(() => {
    return {
      total: items.length,
      published: items.filter((i) => i.isPublished).length,
      pinned: items.filter((i) => i.isPinned && i.isPublished).length,
      scamAlerts: items.filter((i) => i.category === "scam_alert" && i.isPublished).length,
      reminders: items.filter((i) => i.category === "smart_reminder" && i.isPublished).length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filterCat === "all") return items;
    return items.filter((i) => i.category === filterCat);
  }, [items, filterCat]);

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden">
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
          title="Daily Citizen Updates & Alerts"
          subtitle="Upload Daily Updates, Opportunity Radar, Scam Alerts & Smart Deadlines — persisted until Admin edits or deletes"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {/* Persistence Assurance + Upload CTA */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0066CC]">
                <Megaphone className="w-4 h-4" />
                <span>Persistent Daily Citizen Companion Feed</span>
              </div>
              <p className="text-xs text-slate-600">
                Once uploaded, every update stays permanently saved across restarts and appears live in{" "}
                <strong>&ldquo;My Day&rdquo;</strong> on the Homepage &amp; <code>/daily-updates</code> until you edit or delete it.
              </p>
            </div>
            <Button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white font-bold px-4 py-2.5 flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4 text-[#FFB800]" />
              <span>Upload Daily Update</span>
            </Button>
          </div>

          {bannerMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{bannerMsg}</span>
              </span>
              <button type="button" onClick={() => setBannerMsg("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorMsg && !modalOpen && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500">Total Uploaded</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{stats.total}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-sm">
              <div className="text-[11px] font-bold text-emerald-700">Published Live</div>
              <div className="text-2xl font-black text-emerald-900 mt-1">{stats.published}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm">
              <div className="text-[11px] font-bold text-amber-800">Pinned to &ldquo;My Day&rdquo;</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{stats.pinned}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-sm">
              <div className="text-[11px] font-bold text-rose-700">Active Scam Alerts</div>
              <div className="text-2xl font-black text-rose-900 mt-1">{stats.scamAlerts}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-blue-200 shadow-sm">
              <div className="text-[11px] font-bold text-[#0066CC]">Smart Deadlines</div>
              <div className="text-2xl font-black text-[#07152D] mt-1">{stats.reminders}</div>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: `All (${items.length})` },
                { id: "daily_update", label: "Daily Govt Updates" },
                { id: "opportunity_radar", label: "Opportunity Radar" },
                { id: "scam_alert", label: "Scam Alerts" },
                { id: "smart_reminder", label: "Smart Reminders" },
                { id: "my_district", label: "District Alerts" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterCat(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    filterCat === tab.id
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
              onClick={loadUpdates}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {/* Updates Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                  <tr>
                    <th className="px-4 py-3">Category &amp; District</th>
                    <th className="px-4 py-3">Update Title &amp; Summary (EN / TA)</th>
                    <th className="px-4 py-3">Deadline / Action</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3 text-right">Edit / Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                        Loading uploaded daily updates...
                      </td>
                    </tr>
                  ) : filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                        No updates in this category yet. Click &ldquo;Upload Daily Update&rdquo; above.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const meta = DAILY_UPDATE_CATEGORY_META[item.category];
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                          <td className="px-4 py-3.5 whitespace-nowrap space-y-1.5">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${meta.badgeColor}`}
                            >
                              {meta.label_en}
                            </span>
                            <div className="text-[11px] font-semibold text-slate-600">
                              📍 {item.district}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 max-w-md space-y-1">
                            <div className="font-extrabold text-slate-900">{item.title_en}</div>
                            <div className="font-semibold text-[#0066CC] text-[11px]">{item.title_ta}</div>
                            <p className="text-[11px] text-slate-600 line-clamp-2">{item.summary_en}</p>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap space-y-1">
                            {item.deadlineDate ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[11px]">
                                <Calendar className="w-3 h-3" />
                                {item.deadlineDate}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">No expiry</span>
                            )}
                            {item.actionUrl && (
                              <div className="text-[11px] text-slate-500 font-mono truncate max-w-[180px]">
                                {item.actionUrl}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap space-y-1.5">
                            <div>
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleQuickPatch(item.id, { isPublished: !item.isPublished })}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                  item.isPublished
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                {item.isPublished ? (
                                  <>
                                    <Eye className="w-3 h-3" />
                                    <span>Live</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3 h-3" />
                                    <span>Hidden</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div>
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleQuickPatch(item.id, { isPinned: !item.isPinned })}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                  item.isPinned
                                    ? "bg-amber-50 text-amber-900 border-amber-300"
                                    : "bg-white text-slate-500 border-slate-200"
                                }`}
                              >
                                <Pin className="w-3 h-3" />
                                <span>{item.isPinned ? "Pinned in My Day" : "Pin to My Day"}</span>
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleDelete(item)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <AdminFooter />
        </main>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07152D]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-[840px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0066CC]">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>Admin Daily Feed</span>
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#07152D] truncate mt-0.5">
                  {editingId ? "Edit Daily Update" : "Upload New Daily Update / Alert"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#07152D] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto bg-[#F4F8FD] p-5 sm:p-7 space-y-5">
                {errorMsg && (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Update Category *</label>
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value as DailyUpdateCategory })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        <option value="daily_update">Daily Govt Update</option>
                        <option value="opportunity_radar">Opportunity Radar (Jobs/Exams)</option>
                        <option value="scam_alert">Scam Alert (Safety Warning)</option>
                        <option value="smart_reminder">Smart Reminder (Deadline)</option>
                        <option value="my_district">My District Alert</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Target District</label>
                      <select
                        value={form.district}
                        onChange={(e) => setForm({ ...form, district: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        {TN_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Deadline Date (Optional)</label>
                      <input
                        type="date"
                        value={form.deadlineDate}
                        onChange={(e) => setForm({ ...form, deadlineDate: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Title (English) *</label>
                      <input
                        required
                        minLength={4}
                        value={form.title_en}
                        onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                        placeholder="e.g. TNPSC Group 4 Hall Ticket Released"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">தலைப்பு (தமிழ்) *</label>
                      <input
                        required
                        minLength={2}
                        value={form.title_ta}
                        onChange={(e) => setForm({ ...form, title_ta: e.target.value })}
                        placeholder="எ.கா. TNPSC குரூப் 4 ஹால் டிக்கெட் வெளியீடு"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Summary / Details (English) *</label>
                      <textarea
                        required
                        rows={3}
                        minLength={8}
                        value={form.summary_en}
                        onChange={(e) => setForm({ ...form, summary_en: e.target.value })}
                        placeholder="Clear citizen-friendly summary with verified official guidance..."
                        className="w-full min-h-[104px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">விளக்கம் (தமிழ்) *</label>
                      <textarea
                        required
                        rows={3}
                        minLength={4}
                        value={form.summary_ta}
                        onChange={(e) => setForm({ ...form, summary_ta: e.target.value })}
                        placeholder="மக்களுக்கு எளிதாகப் புரியும் தமிழ் விளக்கம்..."
                        className="w-full min-h-[104px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Action URL (Internal or https://)</label>
                      <input
                        value={form.actionUrl}
                        onChange={(e) => setForm({ ...form, actionUrl: e.target.value })}
                        placeholder="/book or /services/... or https://..."
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Button Text (EN)</label>
                      <input
                        value={form.actionLabel_en}
                        onChange={(e) => setForm({ ...form, actionLabel_en: e.target.value })}
                        placeholder="Check Eligibility & Book"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">பட்டன் பெயர் (தமிழ்)</label>
                      <input
                        value={form.actionLabel_ta}
                        onChange={(e) => setForm({ ...form, actionLabel_ta: e.target.value })}
                        placeholder="விவரம் பார்க்க"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F4F8FD] border border-slate-200 text-sm font-bold text-[#172B4D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isPinned}
                        onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                        className="w-5 h-5 rounded accent-[#0066CC]"
                      />
                      <span>Pin to &ldquo;My Day&rdquo; Spotlight on Homepage</span>
                    </label>
                    <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F4F8FD] border border-slate-200 text-sm font-bold text-[#172B4D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isPublished}
                        onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                        className="w-5 h-5 rounded accent-[#0066CC]"
                      />
                      <span>Publish Immediately</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 px-5 sm:px-7 py-4 flex flex-col-reverse sm:flex-row justify-end gap-3 shrink-0">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="min-w-[200px]">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Publish Daily Update"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
