"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Building2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

interface DepartmentRecord {
  id: string;
  name_en: string;
  name_ta: string;
  code?: string;
  website_url?: string;
  services_count?: number;
}

interface DeptFormState {
  name_en: string;
  name_ta: string;
  code: string;
  website_url: string;
}

const INITIAL_FORM: DeptFormState = {
  name_en: "",
  name_ta: "",
  code: "",
  website_url: "",
};

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentRecord | null>(null);
  const [form, setForm] = useState<DeptFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DepartmentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadDepartments = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/departments", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load departments");
      }
      setDepartments(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return departments.filter(
      (d) =>
        !q ||
        d.name_en.toLowerCase().includes(q) ||
        d.name_ta.toLowerCase().includes(q) ||
        (d.code && d.code.toLowerCase().includes(q))
    );
  }, [departments, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openCreate = () => {
    setEditingDept(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (dept: DepartmentRecord) => {
    setEditingDept(dept);
    setForm({
      name_en: dept.name_en,
      name_ta: dept.name_ta,
      code: dept.code || "",
      website_url: dept.website_url || "",
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.name_en.trim().length < 3 || form.name_ta.trim().length < 2) {
      setFormError("Department names in both English and Tamil are required.");
      return;
    }
    if (form.website_url.trim() && !/^https?:\/\//i.test(form.website_url.trim())) {
      setFormError("Website URL must start with http:// or https://.");
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, any> = {
        name_en: form.name_en.trim(),
        name_ta: form.name_ta.trim(),
      };
      if (editingDept) {
        payload.code = form.code.trim();
        payload.website_url = form.website_url.trim();
      } else {
        if (form.code.trim()) payload.code = form.code.trim();
        if (form.website_url.trim()) payload.website_url = form.website_url.trim();
      }

      const res = await fetch(
        editingDept ? `/api/admin/departments/${editingDept.id}` : "/api/admin/departments",
        {
          method: editingDept ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save department");
      }

      if (editingDept) {
        setDepartments((prev) => prev.map((d) => (d.id === editingDept.id ? json.data : d)));
        showToast("Department updated successfully.");
      } else {
        setDepartments((prev) => [json.data, ...prev]);
        showToast("Department added successfully.");
      }
      setEditorOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Failed to save department");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/departments/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete department");
      }
      setDepartments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name_en}".`);
      setDeleteTarget(null);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete department");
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
          title="Departments"
          subtitle="Government bodies and nodal administrative agencies"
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
              <h2 className="text-base font-extrabold text-slate-900">Configured Departments</h2>
              <p className="text-xs text-slate-500">
                {loading
                  ? "Loading departments..."
                  : `${filtered.length} departments matched against live published catalog`}
              </p>
            </div>
            <Button onClick={openCreate} size="sm" className="bg-primary hover:bg-primary-light gap-1.5 self-start sm:self-auto">
              <Plus className="w-4 h-4" />
              <span>Add Department</span>
            </Button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                aria-label="Search departments"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search department name or code..."
                className="pl-9"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200 h-28 animate-pulse" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Departments Found</h3>
              <p className="text-xs text-slate-500">Adjust your search or register a new department.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginated.map((dept) => (
                <div
                  key={dept.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-slate-900 text-sm">{dept.name_en}</h3>
                        {dept.code && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {dept.code}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-tamil mt-0.5">{dept.name_ta}</div>
                      {dept.website_url && (
                        <a
                          href={dept.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:underline mt-1"
                        >
                          <span>Official Website</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                      {dept.services_count ?? 0} published
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-end gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(dept)} className="h-8 px-2.5 gap-1">
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(dept)}
                      className="h-8 px-2.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${dept.name_en}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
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
        badge="Admin Departments"
        title={editingDept ? "Edit Department" : "Add Department"}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
          {formError && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Department Name (English) *</label>
            <Input
              value={form.name_en}
              onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Department Name (Tamil) *</label>
            <Input
              value={form.name_ta}
              onChange={(e) => setForm((f) => ({ ...f, name_ta: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Code (Optional)</label>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="e.g. REV-TN"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Official Website (Optional)</label>
              <Input
                type="url"
                value={form.website_url}
                onChange={(e) => setForm((f) => ({ ...f, website_url: e.target.value }))}
                placeholder="https://www.tn.gov.in"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingDept ? "Save Changes" : "Add Department"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Department Deletion"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Delete department <strong>{deleteTarget?.name_en}</strong>? This action requires Admin authorization.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button onClick={confirmDelete} disabled={deleting} className="bg-rose-600 hover:bg-rose-700 text-white">
              {deleting ? "Deleting..." : "Delete Department"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
