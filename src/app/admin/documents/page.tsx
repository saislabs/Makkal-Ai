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
  FileCheck,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface MasterDoc {
  id: string;
  name_en: string;
  name_ta: string;
  formats?: string;
  accepted_formats?: string;
  category?: string;
  doc_type?: string;
  type?: string;
  max_size_kb?: number;
}

interface DocFormState {
  name_en: string;
  name_ta: string;
  type: string;
  formats: string;
  max_size_kb: string;
}

const INITIAL_FORM: DocFormState = {
  name_en: "",
  name_ta: "",
  type: "Proof of Identity",
  formats: "PDF, JPEG",
  max_size_kb: "200",
};

export default function AdminDocumentsPage() {
  const [docs, setDocs] = useState<MasterDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<MasterDoc | null>(null);
  const [form, setForm] = useState<DocFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MasterDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadDocuments = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/documents", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load master documents");
      }
      setDocs(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const docTypes = useMemo(() => {
    const set = new Set<string>();
    docs.forEach((d) => {
      const t = d.type || d.category || d.doc_type;
      if (t) set.add(t);
    });
    return ["all", ...Array.from(set)];
  }, [docs]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return docs.filter((d) => {
      const t = d.type || d.category || d.doc_type || "Standard Proof";
      const matchesType = typeFilter === "all" || t === typeFilter;
      const matchesQuery =
        !q ||
        d.name_en.toLowerCase().includes(q) ||
        d.name_ta.toLowerCase().includes(q) ||
        t.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [docs, searchQuery, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openCreate = () => {
    setEditingDoc(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (doc: MasterDoc) => {
    setEditingDoc(doc);
    setForm({
      name_en: doc.name_en,
      name_ta: doc.name_ta,
      type: doc.type || doc.category || doc.doc_type || "Standard Proof",
      formats: doc.formats || doc.accepted_formats || "PDF, JPEG",
      max_size_kb: String(doc.max_size_kb || 200),
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.name_en.trim().length < 2 || form.name_ta.trim().length < 2) {
      setFormError("Document name in both English and Tamil is required.");
      return;
    }

    const sizeNum = Number(form.max_size_kb);
    if (!Number.isFinite(sizeNum) || sizeNum < 10 || sizeNum > 51200) {
      setFormError("Max size (KB) must be between 10 and 51200.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name_en: form.name_en.trim(),
        name_ta: form.name_ta.trim(),
        type: form.type.trim(),
        formats: form.formats.trim(),
        max_size_kb: Math.round(sizeNum),
      };

      const res = await fetch(
        editingDoc ? `/api/admin/documents/${editingDoc.id}` : "/api/admin/documents",
        {
          method: editingDoc ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save document");
      }

      if (editingDoc) {
        setDocs((prev) => prev.map((d) => (d.id === editingDoc.id ? json.data : d)));
        showToast("Document definition updated successfully.");
      } else {
        setDocs((prev) => [json.data, ...prev]);
        showToast("Document definition added successfully.");
      }
      setEditorOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Failed to save document");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/documents/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete document");
      }
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name_en}".`);
      setDeleteTarget(null);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete document");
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
          title="Document Master Checklist"
          subtitle="Standardized proof definitions and scanning requirements"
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
              <h2 className="text-base font-extrabold text-slate-900">Standard Documents</h2>
              <p className="text-xs text-slate-500">
                {loading
                  ? "Loading master document definitions..."
                  : `${filtered.length} document definitions synced for e-Sevai uploads`}
              </p>
            </div>
            <Button onClick={openCreate} size="sm" className="bg-primary hover:bg-primary-light gap-1.5 self-start sm:self-auto">
              <Plus className="w-4 h-4" />
              <span>Add Document</span>
            </Button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                aria-label="Search documents"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search document name or proof category..."
                className="pl-9"
              />
            </div>
            <select
              aria-label="Filter by proof type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              {docTypes.map((t) => (
                <option key={t} value={t}>
                  {t === "all" ? "All Proof Types" : t}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200 h-32 animate-pulse" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <FileCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Matching Documents</h3>
              <p className="text-xs text-slate-500">Adjust your filter or add a new standard document definition.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginated.map((doc) => (
                <div key={doc.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-slate-900 text-sm">{doc.name_en}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 shrink-0">
                        {doc.type || doc.category || doc.doc_type || "Standard Proof"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-tamil">{doc.name_ta}</div>
                    <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                      Formats: {doc.formats || doc.accepted_formats || "PDF, JPEG"} • Max {doc.max_size_kb || 200} KB
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-end gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(doc)} className="h-8 px-2.5 gap-1">
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(doc)}
                      className="h-8 px-2.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${doc.name_en}`}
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
        badge="Admin Documents"
        title={editingDoc ? "Edit Master Document" : "Add Master Document"}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
          {formError && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Document Name (English) *</label>
              <Input value={form.name_en} onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Document Name (Tamil) *</label>
              <Input value={form.name_ta} onChange={(e) => setForm((f) => ({ ...f, name_ta: e.target.value }))} required />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Proof Type *</label>
              <Input value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Formats *</label>
              <Input value={form.formats} onChange={(e) => setForm((f) => ({ ...f, formats: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Max Size (KB) *</label>
              <Input type="number" min={10} max={51200} value={form.max_size_kb} onChange={(e) => setForm((f) => ({ ...f, max_size_kb: e.target.value }))} required />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingDoc ? "Save Changes" : "Add Document"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Document Deletion"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Delete document <strong>{deleteTarget?.name_en}</strong> from the master checklist?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button onClick={confirmDelete} disabled={deleting} className="bg-rose-600 hover:bg-rose-700 text-white">
              {deleting ? "Deleting..." : "Delete Document"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
