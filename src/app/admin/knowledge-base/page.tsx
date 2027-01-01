"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Plus, Edit2, Trash2, Search } from "lucide-react";

interface KnowledgeItem {
  id: string;
  query_pattern: string;
  answer_ta: string;
  answer_en: string;
  language: "Tamil" | "English" | "Bilingual";
  related_service: string;
  source_reference: string;
  official_url: string;
  verification_status: "published" | "pending_verification" | "archived";
  last_updated: string;
}

export default function AdminKnowledgeBasePage() {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeItem | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [queryPattern, setQueryPattern] = useState("");
  const [answerTa, setAnswerTa] = useState("");
  const [answerEn, setAnswerEn] = useState("");
  const [lang, setLang] = useState<"Tamil" | "English" | "Bilingual">("Bilingual");
  const [relService, setRelService] = useState("");
  const [sourceRef, setSourceRef] = useState("");
  const [officialUrl, setOfficialUrl] = useState("https://www.tnesevai.tn.gov.in");

  useEffect(() => {
    fetch("/api/admin/knowledge-base", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || `HTTP ${res.status}`);
        }
        if (Array.isArray(json.data)) {
          setItems(json.data);
        }
      })
      .catch((err) => setPageError(err?.message || "Failed to load knowledge base records."))
      .finally(() => setLoading(false));
  }, []);

  const handleOpenAdd = () => {
    setErrorMsg(null);
    setEditingItem(null);
    setQueryPattern("");
    setAnswerTa("");
    setAnswerEn("");
    setLang("Bilingual");
    setRelService("income-certificate");
    setSourceRef("Tamil Nadu Gazette Notification");
    setOfficialUrl("https://www.tnesevai.tn.gov.in");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: KnowledgeItem) => {
    setErrorMsg(null);
    setEditingItem(item);
    setQueryPattern(item.query_pattern);
    setAnswerTa(item.answer_ta || "");
    setAnswerEn(item.answer_en || "");
    setLang(item.language);
    setRelService(item.related_service);
    setSourceRef(item.source_reference);
    setOfficialUrl(item.official_url || "https://www.tnesevai.tn.gov.in");
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const payload = {
        query_pattern: queryPattern.trim(),
        answer_ta: answerTa.trim(),
        answer_en: answerEn.trim(),
        language: lang,
        related_service: relService.trim(),
        source_reference: sourceRef.trim(),
        official_url: officialUrl.trim(),
        verification_status: editingItem?.verification_status || "published",
      };

      const url = editingItem
        ? `/api/admin/knowledge-base/${editingItem.id}`
        : "/api/admin/knowledge-base";
      const method = editingItem ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Failed to save knowledge record");
      }

      if (editingItem) {
        setItems((prev) => prev.map((i) => (i.id === editingItem.id ? json.data : i)));
      } else {
        setItems((prev) => [json.data, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save knowledge record");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setPageError(null);
    try {
      const res = await fetch(`/api/admin/knowledge-base/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete permission denied or failed");
      }
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      setPageError(err?.message || "Failed to delete knowledge record.");
      setDeleteTarget(null);
    }
  };

  const pageSize = 8;
  const filtered = items.filter(
    (i) =>
      i.query_pattern.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.related_service.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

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
          title="AI Knowledge Base"
          subtitle="Curate and audit verified knowledge records used by the Makkal AI Assistant"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {pageError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {pageError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative flex-1 max-w-md min-w-0">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                aria-label="Search knowledge records"
                placeholder="Search knowledge records..."
                className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>

            <Button
              onClick={handleOpenAdd}
              variant="default"
              size="sm"
              className="bg-primary hover:bg-primary-light font-bold flex items-center space-x-1.5 h-10 rounded-xl"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Knowledge Record</span>
            </Button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th scope="col" className="py-3.5 px-4">Query Pattern / Intent</th>
                    <th scope="col" className="py-3.5 px-4">Language</th>
                    <th scope="col" className="py-3.5 px-4">Related Service</th>
                    <th scope="col" className="py-3.5 px-4">Source Reference</th>
                    <th scope="col" className="py-3.5 px-4">Status</th>
                    <th scope="col" className="py-3.5 px-4">Last Updated</th>
                    <th scope="col" className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-600">
                        Loading knowledge records...
                      </td>
                    </tr>
                  ) : paginated.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-600">
                        No knowledge records match your search.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900 max-w-xs">
                          {item.query_pattern}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                            {item.language}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-secondary font-semibold">
                          {item.related_service}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                          {item.source_reference}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={item.verification_status} />
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{item.last_updated}</td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                              title="Edit Record"
                              aria-label={`Edit ${item.query_pattern}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              title="Delete Record"
                              aria-label={`Delete ${item.query_pattern}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Page {page} of {totalPages}</span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
                    Prev
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>

          <AdminFooter />
        </main>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Knowledge Record"
        description={`Permanently delete knowledge record "${deleteTarget?.query_pattern}"?`}
        confirmLabel="Delete Record"
        isDestructive={true}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        badge="AI Knowledge Base"
        title={editingItem ? "Edit Knowledge Record" : "Add Knowledge Record"}
        description="Ground the assistant on official citizen circulars."
        maxWidth="3xl"
      >
        <form onSubmit={handleSave} className="space-y-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-semibold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
              Query Pattern / Citizen Question *
            </label>
            <Input
              value={queryPattern}
              onChange={(e) => setQueryPattern(e.target.value)}
              placeholder="e.g. வருமானச் சான்றிதழ் பெற என்ன தகுதி தேவை?"
              required
              minLength={4}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                Verified Answer (Tamil) *
              </label>
              <textarea
                rows={4}
                value={answerTa}
                onChange={(e) => setAnswerTa(e.target.value)}
                required
                minLength={5}
                className="w-full min-h-[112px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                Verified Answer (English) *
              </label>
              <textarea
                rows={4}
                value={answerEn}
                onChange={(e) => setAnswerEn(e.target.value)}
                required
                minLength={5}
                className="w-full min-h-[112px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Language</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as any)}
                className="w-full min-h-[48px] sm:min-h-[52px] px-4 rounded-xl border border-slate-300 text-base text-[#172B4D] bg-white focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              >
                <option value="Tamil">Tamil</option>
                <option value="English">English</option>
                <option value="Bilingual">Bilingual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Related Service *</label>
              <Input
                value={relService}
                onChange={(e) => setRelService(e.target.value)}
                placeholder="e.g. income-certificate"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Official Reference *</label>
              <Input
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="e.g. Revenue Dept G.O. Ms 132"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Official URL *</label>
              <Input
                type="url"
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://www.tnesevai.tn.gov.in"
                required
              />
            </div>
          </div>

          <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 border-t border-slate-200">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={saving}>
              {saving ? "Saving..." : editingItem ? "Update Record" : "Save Record"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
