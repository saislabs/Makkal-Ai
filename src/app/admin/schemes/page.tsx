"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Award,
} from "lucide-react";
import type { GovernmentScheme, ServiceStatus } from "@/types/service";

interface SchemeFormState {
  title_en: string;
  title_ta: string;
  department_en: string;
  department_ta: string;
  benefit_en: string;
  benefit_ta: string;
  target_audience_en: string;
  target_audience_ta: string;
  eligibility_en_text: string;
  eligibility_ta_text: string;
  short_desc_en: string;
  short_desc_ta: string;
  official_url: string;
  source_reference: string;
  status: ServiceStatus;
}

const INITIAL_FORM: SchemeFormState = {
  title_en: "",
  title_ta: "",
  department_en: "Social Welfare and Women Empowerment Department",
  department_ta: "சமூக நலன் மற்றும் மகளிர் உரிமைத் துறை",
  benefit_en: "",
  benefit_ta: "",
  target_audience_en: "",
  target_audience_ta: "",
  eligibility_en_text: "",
  eligibility_ta_text: "",
  short_desc_en: "",
  short_desc_ta: "",
  official_url: "https://",
  source_reference: "",
  status: "pending_verification",
};

export default function AdminSchemesPage() {
  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingScheme, setEditingScheme] = useState<GovernmentScheme | null>(null);
  const [form, setForm] = useState<SchemeFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<GovernmentScheme | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadSchemes = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/schemes", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load welfare schemes");
      }
      setSchemes(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load schemes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchemes();
  }, []);

  const filteredSchemes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return schemes.filter((s) => {
      const matchesStatus = statusFilter === "all" || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.title_en.toLowerCase().includes(q) ||
        s.title_ta.toLowerCase().includes(q) ||
        s.department_en.toLowerCase().includes(q) ||
        s.benefit_en.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [schemes, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSchemes.length / pageSize));
  const paginatedSchemes = filteredSchemes.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const openCreate = () => {
    setEditingScheme(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (scheme: GovernmentScheme) => {
    setEditingScheme(scheme);
    setForm({
      title_en: scheme.title_en,
      title_ta: scheme.title_ta,
      department_en: scheme.department_en,
      department_ta: scheme.department_ta || "",
      benefit_en: scheme.benefit_en,
      benefit_ta: scheme.benefit_ta || "",
      target_audience_en: scheme.target_audience_en || "",
      target_audience_ta: scheme.target_audience_ta || "",
      eligibility_en_text: Array.isArray(scheme.eligibility_en) ? scheme.eligibility_en.join("\n") : "",
      eligibility_ta_text: Array.isArray(scheme.eligibility_ta) ? scheme.eligibility_ta.join("\n") : "",
      short_desc_en: scheme.short_desc_en || "",
      short_desc_ta: scheme.short_desc_ta || "",
      official_url: scheme.official_url,
      source_reference: scheme.source_reference || "",
      status: scheme.status,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.title_en.trim().length < 3 || form.title_ta.trim().length < 2) {
      setFormError("Both English and Tamil scheme titles are required.");
      return;
    }
    if (!/^https?:\/\//i.test(form.official_url.trim())) {
      setFormError("Official portal URL must start with http:// or https://.");
      return;
    }

    setSaving(true);
    try {
      const eligibility_en = form.eligibility_en_text
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const eligibility_ta = form.eligibility_ta_text
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);

      const payload: Record<string, any> = {
        title_en: form.title_en.trim(),
        title_ta: form.title_ta.trim(),
        department_en: form.department_en.trim(),
        department_ta: form.department_ta.trim() || form.department_en.trim(),
        benefit_en: form.benefit_en.trim(),
        benefit_ta: form.benefit_ta.trim() || form.benefit_en.trim(),
        target_audience_en: form.target_audience_en.trim() || "Eligible citizens of Tamil Nadu",
        target_audience_ta: form.target_audience_ta.trim() || "தமிழ்நாட்டு குடிமக்கள்",
        short_desc_en: form.short_desc_en.trim() || form.title_en.trim(),
        short_desc_ta: form.short_desc_ta.trim() || form.title_ta.trim(),
        official_url: form.official_url.trim(),
        source_reference: form.source_reference.trim() || "Official TN Gazette",
        status: form.status,
      };
      if (eligibility_en.length > 0) payload.eligibility_en = eligibility_en;
      if (eligibility_ta.length > 0) payload.eligibility_ta = eligibility_ta;

      const url = editingScheme
        ? `/api/admin/schemes/${editingScheme.id}`
        : "/api/admin/schemes";
      const method = editingScheme ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save scheme");
      }

      if (editingScheme) {
        setSchemes((prev) => prev.map((s) => (s.id === editingScheme.id ? json.data : s)));
        showToast("Welfare scheme updated successfully.");
      } else {
        setSchemes((prev) => [json.data, ...prev]);
        showToast("Welfare scheme created successfully.");
      }
      notifyAdminCatalogUpdated("schemes");
      setEditorOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Failed to save scheme");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/schemes/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete scheme");
      }
      setSchemes((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      notifyAdminCatalogUpdated("schemes");
      showToast(`Deleted "${deleteTarget.title_en}".`);
      setDeleteTarget(null);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete scheme");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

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
          title="Schemes Management"
          subtitle="Manage Tamil Nadu public welfare schemes and beneficiary guidelines"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          {toastMsg && (
            <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Welfare Schemes Catalog</h2>
              <p className="text-xs text-slate-500">
                {loading
                  ? "Loading live schemes..."
                  : `${filteredSchemes.length} schemes (${schemes.filter((s) => s.status === "published").length} published)`}
              </p>
            </div>
            <Button onClick={openCreate} size="sm" className="bg-primary hover:bg-primary-light gap-1.5 self-start sm:self-auto">
              <Plus className="w-4 h-4" />
              <span>Add Welfare Scheme</span>
            </Button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                aria-label="Search schemes"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by scheme title, Tamil title, department, or benefit..."
                className="pl-9"
              />
            </div>
            <select
              aria-label="Filter schemes by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 h-44 animate-pulse" />
              ))}
            </div>
          ) : paginatedSchemes.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-3">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Matching Welfare Schemes</h3>
              <p className="text-xs text-slate-500">Adjust your search filter or add a new scheme.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {paginatedSchemes.map((scheme) => (
                <div
                  key={scheme.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-secondary uppercase line-clamp-1">
                        {scheme.department_en}
                      </span>
                      <Badge
                        variant={
                          scheme.status === "published"
                            ? "success"
                            : scheme.status === "pending_verification"
                            ? "warning"
                            : "outline"
                        }
                      >
                        {scheme.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <h3 className="font-extrabold text-base text-slate-900">{scheme.title_en}</h3>
                    <p className="text-xs font-semibold text-slate-500 font-tamil">{scheme.title_ta}</p>
                    <div className="p-3 rounded-xl bg-amber-50 text-xs font-bold text-slate-900 border border-amber-200">
                      Benefit: {scheme.benefit_en}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <a
                      href={scheme.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-secondary hover:underline flex items-center space-x-1 font-bold"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => openEdit(scheme)} className="h-8 px-2.5 gap-1">
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(scheme)}
                        className="h-8 px-2.5 text-rose-600 hover:bg-rose-50"
                        aria-label={`Delete ${scheme.title_en}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-xs font-bold text-slate-600 px-2">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}

          <AdminFooter />
        </main>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        badge="Admin Welfare Schemes"
        title={editingScheme ? "Edit Welfare Scheme" : "Add Welfare Scheme"}
        description="Non-Super Admins save as draft or pending_verification; Super Admins can publish."
        maxWidth="3xl"
      >
        <form onSubmit={handleSave} className="space-y-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
          {formError && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Title (English) *</label>
              <Input
                value={form.title_en}
                onChange={(e) => setForm((f) => ({ ...f, title_en: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Title (Tamil) *</label>
              <Input
                value={form.title_ta}
                onChange={(e) => setForm((f) => ({ ...f, title_ta: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Department (English) *</label>
              <Input
                value={form.department_en}
                onChange={(e) => setForm((f) => ({ ...f, department_en: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Department (Tamil)</label>
              <Input
                value={form.department_ta}
                onChange={(e) => setForm((f) => ({ ...f, department_ta: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Benefit (English) *</label>
              <Input
                value={form.benefit_en}
                onChange={(e) => setForm((f) => ({ ...f, benefit_en: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Benefit (Tamil)</label>
              <Input
                value={form.benefit_ta}
                onChange={(e) => setForm((f) => ({ ...f, benefit_ta: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Summary (English)</label>
              <Input
                value={form.short_desc_en}
                onChange={(e) => setForm((f) => ({ ...f, short_desc_en: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Summary (Tamil)</label>
              <Input
                value={form.short_desc_ta}
                onChange={(e) => setForm((f) => ({ ...f, short_desc_ta: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Target Audience (English)</label>
              <Input
                value={form.target_audience_en}
                onChange={(e) => setForm((f) => ({ ...f, target_audience_en: e.target.value }))}
                placeholder="e.g. Women heads of households"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Target Audience (Tamil)</label>
              <Input
                value={form.target_audience_ta}
                onChange={(e) => setForm((f) => ({ ...f, target_audience_ta: e.target.value }))}
                placeholder="எ.கா. குடும்பத் தலைவிகள்"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Eligibility Criteria (EN, one per line)</label>
              <textarea
                rows={3}
                value={form.eligibility_en_text}
                onChange={(e) => setForm((f) => ({ ...f, eligibility_en_text: e.target.value }))}
                className="w-full min-h-[104px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Eligibility Criteria (TA, one per line)</label>
              <textarea
                rows={3}
                value={form.eligibility_ta_text}
                onChange={(e) => setForm((f) => ({ ...f, eligibility_ta_text: e.target.value }))}
                className="w-full min-h-[104px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Official Portal URL *</label>
              <Input
                type="url"
                value={form.official_url}
                onChange={(e) => setForm((f) => ({ ...f, official_url: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as any }))}
                className="w-full min-h-[48px] sm:min-h-[52px] px-4 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              >
                <option value="pending_verification">Pending Verification</option>
                <option value="draft">Draft</option>
                <option value="published">Published (Super Admin)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Government Order / Source Reference</label>
            <Input
              value={form.source_reference}
              onChange={(e) => setForm((f) => ({ ...f, source_reference: e.target.value }))}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="min-w-[180px]">
              {saving ? "Saving..." : editingScheme ? "Save Changes" : "Create Scheme"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Scheme Deletion"
        description="This permanently removes the welfare scheme record from the catalog."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Delete scheme <strong>{deleteTarget?.title_en}</strong>? This action requires Admin authorization and cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {deleting ? "Deleting..." : "Delete Scheme"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
