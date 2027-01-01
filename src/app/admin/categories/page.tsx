"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  AlertCircle,
  CheckCircle2,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { ServiceCategory } from "@/types/service";

interface CategoryFormState {
  slug: string;
  name_en: string;
  name_ta: string;
  description_en: string;
  description_ta: string;
  icon_name: string;
}

const INITIAL_FORM: CategoryFormState = {
  slug: "",
  name_en: "",
  name_ta: "",
  description_en: "",
  description_ta: "",
  icon_name: "Layers",
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ServiceCategory | null>(null);
  const [form, setForm] = useState<CategoryFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ServiceCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadCategories = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/categories", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to load categories");
      }
      setCategories(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return categories.filter(
      (cat) =>
        !q ||
        cat.name_en.toLowerCase().includes(q) ||
        cat.name_ta.toLowerCase().includes(q) ||
        cat.description_en.toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize));
  const paginated = filteredCategories.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openCreate = () => {
    setEditingCat(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (cat: ServiceCategory) => {
    setEditingCat(cat);
    setForm({
      slug: cat.slug || cat.id,
      name_en: cat.name_en,
      name_ta: cat.name_ta,
      description_en: cat.description_en,
      description_ta: cat.description_ta || "",
      icon_name: cat.icon_name || "Layers",
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.name_en.trim().length < 2 || form.name_ta.trim().length < 2) {
      setFormError("Both English and Tamil category names are required.");
      return;
    }

    setSaving(true);
    try {
      const generatedSlug =
        form.slug.trim() ||
        form.name_en
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

      const payload: Record<string, any> = {
        name_en: form.name_en.trim(),
        name_ta: form.name_ta.trim(),
        description_en: form.description_en.trim(),
        description_ta: form.description_ta.trim() || form.description_en.trim(),
        icon_name: form.icon_name.trim() || "Layers",
      };
      if (!editingCat && generatedSlug) {
        payload.slug = generatedSlug;
      }

      const res = await fetch(
        editingCat ? `/api/admin/categories/${editingCat.id}` : "/api/admin/categories",
        {
          method: editingCat ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to save category");
      }

      if (editingCat) {
        setCategories((prev) => prev.map((c) => (c.id === editingCat.id ? json.data : c)));
        showToast("Category updated successfully.");
      } else {
        setCategories((prev) => [json.data, ...prev]);
        showToast("Category created successfully.");
      }
      notifyAdminCatalogUpdated("categories");
      setEditorOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to delete category");
      }
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      notifyAdminCatalogUpdated("categories");
      showToast(`Deleted "${deleteTarget.name_en}".`);
      setDeleteTarget(null);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete category");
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
          title="Service Categories"
          subtitle="Taxonomy and classification of public government services"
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
              <h2 className="text-base font-extrabold text-slate-900">Configured Categories</h2>
              <p className="text-xs text-slate-500">
                {loading ? "Loading categories..." : `${filteredCategories.length} citizen entry-points configured`}
              </p>
            </div>
            <Button onClick={openCreate} size="sm" className="bg-primary hover:bg-primary-light gap-1.5 self-start sm:self-auto">
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </Button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                aria-label="Search categories"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search category name or description..."
                className="pl-9"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200 h-32 animate-pulse" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <FolderKanban className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Categories Found</h3>
              <p className="text-xs text-slate-500">Create a new category or clear your search query.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginated.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-sm">{cat.name_en}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 shrink-0">
                        {cat.service_count} published
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-500 font-tamil">{cat.name_ta}</div>
                    <p className="text-xs text-slate-500 leading-relaxed">{cat.description_en}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(cat)} className="h-8 px-2.5 gap-1">
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(cat)}
                      className="h-8 px-2.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${cat.name_en}`}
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
        badge="Admin Categories"
        title={editingCat ? "Edit Category" : "Add Service Category"}
        description="Categories organize citizen services in public directories and filters."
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
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Name (English) *</label>
              <Input
                value={form.name_en}
                onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Name (Tamil) *</label>
              <Input
                value={form.name_ta}
                onChange={(e) => setForm((f) => ({ ...f, name_ta: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Slug (lowercase/hyphens)</label>
              <Input
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                disabled={Boolean(editingCat)}
                placeholder="e.g. revenue-certificates"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Icon Key</label>
              <Input
                value={form.icon_name}
                onChange={(e) => setForm((f) => ({ ...f, icon_name: e.target.value }))}
                placeholder="Layers"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Description (English) *</label>
            <Input
              value={form.description_en}
              onChange={(e) => setForm((f) => ({ ...f, description_en: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Description (Tamil)</label>
            <Input
              value={form.description_ta}
              onChange={(e) => setForm((f) => ({ ...f, description_ta: e.target.value }))}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingCat ? "Save Changes" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Category Deletion"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Delete category <strong>{deleteTarget?.name_en}</strong>? Existing services referencing it will need reassignment.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button onClick={confirmDelete} disabled={deleting} className="bg-rose-600 hover:bg-rose-700 text-white">
              {deleting ? "Deleting..." : "Delete Category"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
