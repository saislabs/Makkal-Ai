"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import type { GovernmentSource } from "@/lib/data/admin-mock";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import {
  Globe,
  ExternalLink,
  RefreshCw,
  Plus,
  Search,
  Edit3,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface SourceFormState {
  name: string;
  department: string;
  official_url: string;
  status: "active" | "needs_review" | "broken";
}

const INITIAL_FORM: SourceFormState = {
  name: "",
  department: "",
  official_url: "https://",
  status: "active",
};

export default function AdminSourcesPage() {
  const [sources, setSources] = useState<GovernmentSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [auditingId, setAuditingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<GovernmentSource | null>(null);
  const [form, setForm] = useState<SourceFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<GovernmentSource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadSources = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/sources", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load government sources");
      }
      setSources(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load government sources");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSources();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return sources.filter((src) => {
      const matchesStatus = statusFilter === "all" || src.status === statusFilter;
      const matchesQuery =
        !q ||
        src.name.toLowerCase().includes(q) ||
        src.department.toLowerCase().includes(q) ||
        src.official_url.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [sources, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleAudit = async (id: string) => {
    setAuditingId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/sources/${id}/audit`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Source health audit failed");
      }
      if (json.data) {
        setSources((prev) => prev.map((s) => (s.id === id ? json.data : s)));
      }
      showToast(json.message || "Source audited successfully.");
    } catch (err: any) {
      setErrorMsg(err?.message || "Source health audit failed");
    } finally {
      setAuditingId(null);
    }
  };

  const openCreate = () => {
    setEditingSource(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (src: GovernmentSource) => {
    setEditingSource(src);
    setForm({
      name: src.name,
      department: src.department,
      official_url: src.official_url,
      status: src.status,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.name.trim().length < 3 || form.department.trim().length < 3) {
      setFormError("Portal name and department are required.");
      return;
    }
    if (!/^https?:\/\//i.test(form.official_url.trim())) {
      setFormError("Official portal URL must begin with http:// or https://.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        department: form.department.trim(),
        official_url: form.official_url.trim(),
        status: form.status,
      };
      const res = await fetch(
        editingSource ? `/api/admin/sources/${editingSource.id}` : "/api/admin/sources",
        {
          method: editingSource ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save source portal");
      }

      if (editingSource) {
        setSources((prev) => prev.map((s) => (s.id === editingSource.id ? json.data : s)));
        showToast("Official source updated successfully.");
      } else {
        setSources((prev) => [json.data, ...prev]);
        showToast("Official source registered successfully.");
      }
      setEditorOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Failed to save source portal");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/sources/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete source portal");
      }
      setSources((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      showToast(`Removed source "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete source portal");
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
          title="Government Sources"
          subtitle="Audit official state and central portal integrations referenced in catalog guides"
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
              <h2 className="text-base font-extrabold text-slate-900">Official Portal Directory</h2>
              <p className="text-xs text-slate-500">
                {loading
                  ? "Loading portal directory..."
                  : `${filtered.length} official portals indexed against published services.`}
              </p>
            </div>
            <Button onClick={openCreate} size="sm" className="bg-primary hover:bg-primary-light gap-1.5 self-start sm:self-auto">
              <Plus className="w-4 h-4" />
              <span>Register Source</span>
            </Button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                aria-label="Search sources"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search portal name, department, or domain..."
                className="pl-9"
              />
            </div>
            <select
              aria-label="Filter sources by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="needs_review">Needs Review</option>
              <option value="broken">Broken</option>
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 h-48 animate-pulse" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <Globe className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Matching Government Sources</h3>
              <p className="text-xs text-slate-500">Adjust filters or register a new official portal.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginated.map((src) => (
                <div
                  key={src.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-secondary flex items-center justify-center">
                        <Globe className="w-5 h-5" />
                      </div>
                      <Badge
                        variant={
                          src.status === "active"
                            ? "success"
                            : src.status === "broken"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {src.status === "active"
                          ? "Active Portal"
                          : src.status === "broken"
                          ? "Broken"
                          : "Needs Review"}
                      </Badge>
                    </div>

                    <h3 className="font-extrabold text-slate-900 text-base">{src.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{src.department}</p>

                    <div className="pt-3 mt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Matched Published Services:</span>
                        <strong className="text-slate-800">{src.verified_services_count}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Last Checked:</span>
                        <strong className="text-emerald-700">{src.last_scraped_or_verified}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={src.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-secondary hover:underline flex items-center space-x-1"
                    >
                      <span>Visit Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <div className="flex items-center gap-1">
                      <Button
                        onClick={() => handleAudit(src.id)}
                        variant="outline"
                        size="sm"
                        disabled={auditingId === src.id}
                        className="h-8 px-2.5 text-xs flex items-center space-x-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${auditingId === src.id ? "animate-spin" : ""}`} />
                        <span>{auditingId === src.id ? "Checking..." : "Audit"}</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(src)}
                        className="h-8 px-2"
                        aria-label={`Edit ${src.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(src)}
                        className="h-8 px-2 text-rose-600 hover:bg-rose-50"
                        aria-label={`Delete ${src.name}`}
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
              <Button variant="outline" size="sm" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-xs font-bold text-slate-600 px-2">
                Page {currentPage} of {totalPages}
              </span>
              <Button variant="outline" size="sm" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}

          <AdminFooter />
        </main>
      </div>

      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        badge="Admin Official Sources"
        title={editingSource ? "Edit Government Source" : "Register Government Source"}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
          {formError && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Source Portal Name *</label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Nodal Department *</label>
            <Input value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} required />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Official Portal URL *</label>
              <Input type="url" value={form.official_url} onChange={(e) => setForm((f) => ({ ...f, official_url: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as any }))}
                className="w-full min-h-[48px] sm:min-h-[52px] px-4 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              >
                <option value="active">Active</option>
                <option value="needs_review">Needs Review</option>
                <option value="broken">Broken</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingSource ? "Save Changes" : "Register Source"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Source Removal"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Remove official source <strong>{deleteTarget?.name}</strong> from the directory?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button onClick={confirmDelete} disabled={deleting} className="bg-rose-600 hover:bg-rose-700 text-white">
              {deleting ? "Deleting..." : "Remove Source"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
