"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Button } from "@/components/ui/Button";
import { SeoEntityType, SeoMetadataFields } from "@/types/seo";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Globe,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";

interface SeoEditableItem {
  entityType: SeoEntityType;
  id: string;
  slug: string;
  title_en: string;
  title_ta: string;
  desc_en: string;
  desc_ta: string;
  status: string;
  sourceUrl: string;
  lastVerifiedDate: string;
  seo: SeoMetadataFields;
}

export default function AdminSeoDashboardPage() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [items, setItems] = useState<SeoEditableItem[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  // Modal editor state
  const [editing, setEditing] = useState<SeoEditableItem | null>(null);
  const [editForm, setEditForm] = useState({
    slug: "",
    status: "",
    sourceUrl: "",
    lastVerifiedDate: "",
    seo_title_en: "",
    seo_title_ta: "",
    meta_description_en: "",
    meta_description_ta: "",
    canonical_url: "",
    og_image: "",
    keywords_en: "",
    keywords_ta: "",
    noindex: false,
    review_status: "human_reviewed" as "human_reviewed" | "needs_review" | "draft",
  });
  const [saving, setSaving] = useState(false);

  // New Job drawer
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobForm, setJobForm] = useState({
    title_en: "",
    title_ta: "",
    slug: "",
    hiring_org_en: "Tamil Nadu Public Service Commission (TNPSC)",
    hiring_org_ta: "தமிழ்நாடு அரசுப் பணியாளர் தேர்வாணையம்",
    category: "tnpsc",
    qualification: "Graduate",
    district: "All Tamil Nadu",
    age_limit_en: "18 to 32 years",
    age_limit_ta: "18 முதல் 32 வயது வரை",
    vacancies_text: "Check official notification",
    start_date: "2027-01-01",
    end_date: "2027-02-15",
    summary_en: "",
    summary_ta: "",
    official_apply_url: "https://www.tnpscexams.in",
    source_url: "https://www.tnpsc.gov.in",
    status: "active",
  });

  const loadSeoData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/seo", { cache: "no-store" });
      const json = await res.json();
      if (json?.success && json.data) {
        setItems(json.data.items || []);
        setSummary(json.data.summary || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSeoData();
  }, [loadSeoData]);

  const openEditor = (item: SeoEditableItem) => {
    setEditing(item);
    setEditForm({
      slug: item.slug,
      status: item.status,
      sourceUrl: item.sourceUrl || "",
      lastVerifiedDate: item.lastVerifiedDate || "",
      seo_title_en: item.seo?.seo_title_en || item.title_en,
      seo_title_ta: item.seo?.seo_title_ta || item.title_ta,
      meta_description_en: item.seo?.meta_description_en || item.desc_en,
      meta_description_ta: item.seo?.meta_description_ta || item.desc_ta,
      canonical_url: item.seo?.canonical_url || "",
      og_image: item.seo?.og_image || "",
      keywords_en: (item.seo?.keywords_en || []).join(", "),
      keywords_ta: (item.seo?.keywords_ta || []).join(", "),
      noindex: Boolean(item.seo?.noindex),
      review_status: item.seo?.review_status || "human_reviewed",
    });
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: editing.entityType,
          id: editing.id,
          slug: editForm.slug,
          status: editForm.status,
          sourceUrl: editForm.sourceUrl,
          lastVerifiedDate: editForm.lastVerifiedDate,
          seo: {
            seo_title_en: editForm.seo_title_en,
            seo_title_ta: editForm.seo_title_ta,
            meta_description_en: editForm.meta_description_en,
            meta_description_ta: editForm.meta_description_ta,
            canonical_url: editForm.canonical_url,
            og_image: editForm.og_image,
            keywords_en: editForm.keywords_en
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            keywords_ta: editForm.keywords_ta
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            noindex: editForm.noindex,
            review_status: editForm.review_status,
          },
        }),
      });
      const json = await res.json();
      if (json?.success) {
        setMsg(`Saved SEO metadata for "${editing.title_en}".`);
        setEditing(null);
        loadSeoData();
      } else {
        setMsg(json?.message || "Failed to save SEO update.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/seo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(jobForm),
    });
    const json = await res.json();
    if (json?.success) {
      setMsg("New Government Job notification published & added to /sitemap-jobs.xml!");
      setJobModalOpen(false);
      loadSeoData();
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterType !== "all" && item.entityType !== filterType) return false;
      if (!q) return true;
      return (
        item.title_en.toLowerCase().includes(q) ||
        item.title_ta.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, filterType, search]);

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
          title="SEO, AEO & Organic Growth CMS"
          subtitle="Manage Tamil/English metadata, JobPosting expiry, sitemaps, and Search Console readiness"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {msg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
              {msg}
            </div>
          )}

          {/* Top SEO Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500">Canonical Pages</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary?.totalIndexableCanonicalUrls ?? "—"}
              </div>
              <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                {summary?.totalMultilingualUrls ?? 0} total (/ta + /en + default)
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-[#0066CC]">Active Job Guides</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {summary?.countsByModule?.activeJobs ?? 0}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {summary?.countsByModule?.closedJobs ?? 0} closed (schema removed)
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-purple-700">Services & Schemes</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {(summary?.countsByModule?.services || 0) + (summary?.countsByModule?.schemes || 0)}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Published & Verified</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-amber-700">Local District & CSC</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {(summary?.countsByModule?.districts || 0) + (summary?.countsByModule?.cscDistricts || 0)}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Verified Local Landing Pages</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-emerald-700">GA4 / GSC / Bing</div>
              <div className="text-xs font-extrabold text-slate-900 mt-1.5 space-y-0.5">
                <div>GA4: {summary?.integrations?.ga4Configured ? "Connected" : "Set Env Var"}</div>
                <div>GSC: {summary?.integrations?.gscVerificationConfigured ? "Verified" : "Set Env Var"}</div>
              </div>
            </div>
          </div>

          {/* Sitemaps & Action Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-extrabold text-slate-900 text-sm">
                <TrendingUp className="w-4 h-4 text-[#0066CC]" />
                <span>Segmented XML Sitemaps Active (7 Endpoints)</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {(summary?.sitemaps || []).map((sm: string) => (
                  <a
                    key={sm}
                    href={sm}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#0066CC] font-semibold inline-flex items-center gap-1"
                  >
                    <span>{sm}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
            <Button
              type="button"
              onClick={() => setJobModalOpen(true)}
              className="rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4 text-[#FFB800]" />
              <span>Add Government Job Post</span>
            </Button>
          </div>

          {/* SEO CMS Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All Content" },
                  { id: "service", label: "Services" },
                  { id: "scheme", label: "Schemes" },
                  { id: "job", label: "Jobs" },
                  { id: "scholarship", label: "Scholarships" },
                  { id: "document", label: "Documents" },
                  { id: "guide", label: "Guides" },
                  { id: "district", label: "Districts" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilterType(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      filterType === t.id
                        ? "bg-[#07152D] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by title or slug..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-extrabold">
                  <tr>
                    <th className="px-4 py-3">Module / Slug</th>
                    <th className="px-4 py-3">English & Tamil Titles</th>
                    <th className="px-4 py-3">Status & Review</th>
                    <th className="px-4 py-3">Last Verified</th>
                    <th className="px-4 py-3 text-right">Edit SEO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Loading SEO content inventory...
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => (
                      <tr key={`${item.entityType}-${item.id}`} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0066CC] font-extrabold uppercase text-[10px]">
                            {item.entityType}
                          </span>
                          <div className="text-[11px] font-mono text-slate-600 mt-1">/{item.slug}</div>
                        </td>
                        <td className="px-4 py-3 max-w-md">
                          <div className="font-bold text-slate-900 truncate">
                            {item.seo?.seo_title_en || item.title_en}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {item.seo?.seo_title_ta || item.title_ta}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] uppercase">
                            {item.status}
                          </span>
                          {item.seo?.noindex && (
                            <span className="ml-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                              noindex
                            </span>
                          )}
                          <div className="text-[10px] text-emerald-700 font-semibold mt-1 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            {item.seo?.review_status || "human_reviewed"}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {item.lastVerifiedDate || "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEditor(item)}
                            className="px-3 py-1.5 rounded-lg bg-[#07152D] hover:bg-[#0066CC] text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit SEO</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>

        <AdminFooter />
      </div>

      {/* SEO Editor Modal with Live SERP Preview */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#07152D]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-[880px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0066CC]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>SEO &amp; Search Console</span>
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#07152D] truncate mt-0.5">
                  Edit SEO Metadata ({editing.entityType.toUpperCase()})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#07152D] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSeo} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto bg-[#F4F8FD] p-5 sm:p-7 space-y-5">
                {/* Live Google SERP Preview */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
                  <div className="text-[11px] font-extrabold uppercase text-slate-400">
                    Live Google Search Preview
                  </div>
                  <div className="text-xs text-emerald-700 font-medium">
                    {summary?.integrations?.siteUrl || "https://makkal-ai.vercel.app"}/en/{editForm.slug}
                  </div>
                  <div className="text-base sm:text-lg font-bold text-[#1a0dab]">
                    {editForm.seo_title_en || editing.title_en} | MAKKAL AI
                  </div>
                  <div className="text-sm text-slate-600 line-clamp-2">
                    {editForm.meta_description_en || editing.desc_en}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        SEO Title (English) — {editForm.seo_title_en.length}/60
                      </label>
                      <input
                        type="text"
                        value={editForm.seo_title_en}
                        onChange={(e) => setEditForm({ ...editForm, seo_title_en: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        SEO Title (தமிழ்) — {editForm.seo_title_ta.length}/70
                      </label>
                      <input
                        type="text"
                        value={editForm.seo_title_ta}
                        onChange={(e) => setEditForm({ ...editForm, seo_title_ta: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Meta Description (English) — {editForm.meta_description_en.length}/160
                      </label>
                      <textarea
                        rows={3}
                        value={editForm.meta_description_en}
                        onChange={(e) => setEditForm({ ...editForm, meta_description_en: e.target.value })}
                        className="w-full min-h-[104px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Meta Description (தமிழ்) — {editForm.meta_description_ta.length}/160
                      </label>
                      <textarea
                        rows={3}
                        value={editForm.meta_description_ta}
                        onChange={(e) => setEditForm({ ...editForm, meta_description_ta: e.target.value })}
                        className="w-full min-h-[104px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">URL Slug</label>
                      <input
                        type="text"
                        value={editForm.slug}
                        onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base font-mono text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Publish / Expiry Status</label>
                      <select
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        <option value="published">published</option>
                        <option value="active">active (jobs)</option>
                        <option value="closed">closed (jobs)</option>
                        <option value="expired">expired (removes JobPosting schema)</option>
                        <option value="pending_verification">pending_verification</option>
                        <option value="draft">draft</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Human Review Status</label>
                      <select
                        value={editForm.review_status}
                        onChange={(e) => setEditForm({ ...editForm, review_status: e.target.value as any })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        <option value="human_reviewed">Human Reviewed</option>
                        <option value="needs_review">Needs Review</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Target Keywords (EN, comma separated)
                      </label>
                      <input
                        type="text"
                        value={editForm.keywords_en}
                        onChange={(e) => setEditForm({ ...editForm, keywords_en: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Target Keywords (தமிழ், comma separated)
                      </label>
                      <input
                        type="text"
                        value={editForm.keywords_ta}
                        onChange={(e) => setEditForm({ ...editForm, keywords_ta: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Canonical Override URL</label>
                      <input
                        type="url"
                        value={editForm.canonical_url}
                        onChange={(e) => setEditForm({ ...editForm, canonical_url: e.target.value })}
                        placeholder="Optional custom canonical"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Official Source URL</label>
                      <input
                        type="url"
                        value={editForm.sourceUrl}
                        onChange={(e) => setEditForm({ ...editForm, sourceUrl: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Last Verified Date</label>
                      <input
                        type="text"
                        value={editForm.lastVerifiedDate}
                        onChange={(e) => setEditForm({ ...editForm, lastVerifiedDate: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F4F8FD] border border-slate-200 text-sm font-bold text-[#172B4D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.noindex}
                      onChange={(e) => setEditForm({ ...editForm, noindex: e.target.checked })}
                      className="w-5 h-5 mt-0.5 rounded accent-[#0066CC] shrink-0"
                    />
                    <span>Exclude from Search Engines (noindex &amp; omit from sitemaps)</span>
                  </label>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 px-5 sm:px-7 py-4 flex flex-col-reverse sm:flex-row justify-end gap-3 shrink-0">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="min-w-[240px]">
                  {saving ? "Saving..." : "Save SEO Metadata & Update Sitemap"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Job Creation Modal */}
      {jobModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07152D]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-[820px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0066CC]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Government Recruitment SEO</span>
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#07152D] truncate mt-0.5">
                  Publish Verified Government Job Notification
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                aria-label="Close modal"
                className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#07152D] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto bg-[#F4F8FD] p-5 sm:p-7">
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Job Title (English) *</label>
                      <input
                        required
                        placeholder="Job Title (English)"
                        value={jobForm.title_en}
                        onChange={(e) => setJobForm({ ...jobForm, title_en: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">பணித் தலைப்பு (தமிழ்) *</label>
                      <input
                        required
                        placeholder="பணித் தலைப்பு (தமிழ்)"
                        value={jobForm.title_ta}
                        onChange={(e) => setJobForm({ ...jobForm, title_ta: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">URL Slug *</label>
                      <input
                        required
                        placeholder="URL slug (e.g. tnpsc-group-2-2027)"
                        value={jobForm.slug}
                        onChange={(e) => setJobForm({ ...jobForm, slug: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base font-mono text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Recruitment Category *</label>
                      <select
                        value={jobForm.category}
                        onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        <option value="tnpsc">TNPSC</option>
                        <option value="tnusrb">TNUSRB Police</option>
                        <option value="teachers">Teachers (TRB)</option>
                        <option value="banking">Banking</option>
                        <option value="central_govt">Central Govt</option>
                        <option value="state_govt">TN State Govt</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Qualification *</label>
                      <input
                        required
                        placeholder="Qualification (e.g. 12th / Graduate)"
                        value={jobForm.qualification}
                        onChange={(e) => setJobForm({ ...jobForm, qualification: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">District *</label>
                      <input
                        required
                        placeholder="District (e.g. All Tamil Nadu)"
                        value={jobForm.district}
                        onChange={(e) => setJobForm({ ...jobForm, district: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Application Start Date *</label>
                      <input
                        required
                        type="date"
                        value={jobForm.start_date}
                        onChange={(e) => setJobForm({ ...jobForm, start_date: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Application Closing Date *</label>
                      <input
                        required
                        type="date"
                        value={jobForm.end_date}
                        onChange={(e) => setJobForm({ ...jobForm, end_date: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Original Summary (English) *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Original summary (English)"
                      value={jobForm.summary_en}
                      onChange={(e) => setJobForm({ ...jobForm, summary_en: e.target.value })}
                      className="w-full min-h-[96px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">தமிழ் விளக்கம் *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="தமிழ் விளக்கம்"
                      value={jobForm.summary_ta}
                      onChange={(e) => setJobForm({ ...jobForm, summary_ta: e.target.value })}
                      className="w-full min-h-[96px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                    />
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 z-10 bg-white border-t border-slate-200 px-5 sm:px-7 py-4 flex flex-col-reverse sm:flex-row justify-end gap-3 shrink-0">
                <Button type="button" variant="outline" onClick={() => setJobModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="min-w-[260px]">
                  Publish Job Guide &amp; Update /sitemap-jobs.xml
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
