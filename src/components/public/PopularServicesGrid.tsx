"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { ServiceActionModal, type ServiceModalTab } from "@/components/shared/ServiceActionModal";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import {
  CORE_SERVICE_CATEGORIES,
  filterCustomAdminCategories,
  matchServicesForCoreCategory,
} from "@/lib/services/category-taxonomy";
import type { GovernmentScheme, GovernmentService, ServiceCategory } from "@/types/service";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Gift,
  IndianRupee,
  Search,
  Sparkles,
} from "lucide-react";

interface PopularServicesGridProps {
  initialServices?: GovernmentService[];
  initialCategories?: ServiceCategory[];
  initialSchemes?: GovernmentScheme[];
}

type CatalogEntry =
  | { kind: "service"; item: GovernmentService; asService: GovernmentService }
  | { kind: "scheme"; item: GovernmentScheme; asService: GovernmentService };

export const PopularServicesGrid: React.FC<PopularServicesGridProps> = ({
  initialServices = [],
  initialCategories = [],
  initialSchemes = [],
}) => {
  const { language } = useLanguage();
  const isTa = language === "ta";

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const [modalService, setModalService] = useState<GovernmentService | null>(null);
  const [modalTab, setModalTab] = useState<ServiceModalTab>("eligibility");

  const openModal = (service: GovernmentService, tab: ServiceModalTab) => {
    setModalService(service);
    setModalTab(tab);
  };

  // Combine live published Services + live published Schemes into one browseable Homepage catalog
  const allEntries: CatalogEntry[] = useMemo(() => {
    const serviceEntries: CatalogEntry[] = initialServices.map((svc) => ({
      kind: "service",
      item: svc,
      asService: svc,
    }));

    const existingSlugs = new Set(initialServices.map((s) => s.slug));
    const schemeEntries: CatalogEntry[] = initialSchemes
      .filter((sch) => !existingSlugs.has(sch.slug))
      .map((sch) => ({
        kind: "scheme",
        item: sch,
        asService: schemeToGovernmentService(sch),
      }));

    return [...serviceEntries, ...schemeEntries];
  }, [initialServices, initialSchemes]);

  // Build filter tabs dynamically using the exact shared Service Categories + custom Admin categories
  const categoryGroups = useMemo(() => {
    const combinedServices = allEntries.map((e) => e.asService);
    const customCats = filterCustomAdminCategories(initialCategories, combinedServices);
    const groups: Array<{
      id: string;
      en: string;
      ta: string;
      entries: CatalogEntry[];
    }> = [];

    for (const def of CORE_SERVICE_CATEGORIES) {
      const matchedServices = matchServicesForCoreCategory(def, combinedServices, customCats);
      if (["grievance", "csc", "ai-learning"].includes(def.id) && matchedServices.length === 0) {
        continue;
      }
      const matchedKeys = new Set(matchedServices.map((s) => s.slug || s.id));
      groups.push({
        id: def.id,
        en: `${groups.length + 1 < 10 ? "0" : ""}${groups.length + 1}. ${def.title_en}`,
        ta: `${groups.length + 1 < 10 ? "0" : ""}${groups.length + 1}. ${def.title_ta}`,
        entries: allEntries.filter((e) => matchedKeys.has(e.asService.slug || e.asService.id)),
      });
    }

    for (const cat of customCats) {
      const matchedEntries = allEntries.filter(
        (e) =>
          e.asService.category_id === cat.id ||
          e.asService.category_id === cat.slug ||
          (e.asService.category_en &&
            e.asService.category_en.toLowerCase() === cat.name_en.toLowerCase())
      );
      if (matchedEntries.length === 0) continue;
      groups.push({
        id: cat.id,
        en: `${groups.length + 1 < 10 ? "0" : ""}${groups.length + 1}. ${cat.name_en}`,
        ta: `${groups.length + 1 < 10 ? "0" : ""}${groups.length + 1}. ${cat.name_ta || cat.name_en}`,
        entries: matchedEntries,
      });
    }

    return groups;
  }, [initialCategories, allEntries]);

  const categoryTabs = useMemo(
    () => [
      {
        id: "all",
        en: "All Services & Schemes",
        ta: "அனைத்து சேவைகள் & திட்டங்கள்",
        count: allEntries.length,
      },
      ...categoryGroups.map((g) => ({
        id: g.id,
        en: g.en,
        ta: g.ta,
        count: g.entries.length,
      })),
    ],
    [allEntries.length, categoryGroups]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseEntries =
      activeCategory === "all"
        ? allEntries
        : categoryGroups.find((g) => g.id === activeCategory)?.entries || [];

    if (!q) return baseEntries;
    return baseEntries.filter((entry) => {
      const svc = entry.asService;
      return (
        svc.title_en.toLowerCase().includes(q) ||
        svc.title_ta.toLowerCase().includes(q) ||
        svc.department_en.toLowerCase().includes(q) ||
        svc.category_en.toLowerCase().includes(q) ||
        svc.short_desc_en.toLowerCase().includes(q)
      );
    });
  }, [allEntries, categoryGroups, activeCategory, searchQuery]);

  const visibleLimit = showAll || activeCategory !== "all" || searchQuery.trim() ? filteredEntries.length : 12;
  const visibleEntries = filteredEntries.slice(0, visibleLimit);

  return (
    <section id="live-catalog" aria-labelledby="popular-services-heading" className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF3FF] text-[#0B2D55] text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#1267C5]" />
              <span>
                {isTa
                  ? "நிர்வாகப் பதிவேற்றத்திலிருந்து நேரடி பட்டியல்"
                  : "Synced Live from Admin Catalog • Direct CSC Booking"}
              </span>
            </div>
            <h2 id="popular-services-heading" className="text-2xl sm:text-3xl font-extrabold text-[#0B2D55]">
              {isTa
                ? "அரசு சேவைகள், சான்றிதழ்கள் & நலத்திட்டங்கள்"
                : "Services, Certificates & Welfare Schemes"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isTa
                ? "தேவையான சேவையைத் தேர்ந்தெடுத்து தகுதி & ஆவணங்களைச் சரிபார்த்து உடனே CSC மையத்தில் முன்பதிவு செய்யுங்கள்."
                : "Pick any service or scheme uploaded by Admin to check eligibility, verify documents, or book a CSC center slot directly."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isTa ? "சேவை தேடுக..." : "Filter services or schemes..."}
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-xs font-medium text-[#172B4D] bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
              />
            </div>

            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#0B2D55] transition-colors shrink-0"
            >
              <span>{isTa ? "அனைத்து சேவைகளும்" : "Full Directory"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Dynamic Category Filter Pills */}
        {categoryTabs.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categoryTabs.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(tab.id);
                    setShowAll(false);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all inline-flex items-center gap-1.5 ${
                    active
                      ? "bg-[#0B2D55] text-white border-[#0B2D55] shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-white"
                  }`}
                >
                  <span>{isTa ? tab.ta : tab.en}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      active ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Services & Schemes Grid */}
        {visibleEntries.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-600">
            {isTa
              ? "தேர்ந்தெடுத்த பிரிவில் சேவைகள் இல்லை."
              : "No matching services or schemes found in this filter."}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {visibleEntries.map((entry) => {
              const svc = entry.asService;
              const isScheme = entry.kind === "scheme";
              const detailHref = isScheme ? `/schemes/${svc.slug}` : `/services/${svc.slug}`;
              const directBookHref = isScheme
                ? `/book?service=${encodeURIComponent(svc.slug)}&kind=scheme`
                : `/book?service=${encodeURIComponent(svc.slug)}`;

              return (
                <article
                  key={`${entry.kind}-${svc.id || svc.slug}`}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider truncate max-w-[170px] ${
                          isScheme
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-[#EAF3FF] text-[#1267C5]"
                        }`}
                      >
                        {isScheme ? (
                          <span className="inline-flex items-center gap-1">
                            <Gift className="w-3 h-3" />
                            <span>{isTa ? "நலத்திட்டம்" : "Welfare Scheme"}</span>
                          </span>
                        ) : (
                          isTa ? svc.category_ta || svc.category_en : svc.category_en
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span className="truncate max-w-[90px]">
                          {isTa ? svc.processing_time_ta : svc.processing_time_en}
                        </span>
                      </span>
                    </div>

                    <div>
                      <Link href={detailHref} className="group/title block">
                        <h3 className="text-base font-extrabold text-[#172B4D] group-hover/title:text-[#1267C5] transition-colors leading-snug line-clamp-2">
                          {isTa ? svc.title_ta : svc.title_en}
                        </h3>
                      </Link>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {isTa ? svc.short_desc_ta : svc.short_desc_en}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <IndianRupee className="w-3 h-3" />
                        <span className="truncate max-w-[115px]">
                          {isTa ? svc.fee_ta : svc.fee_en}
                        </span>
                      </span>
                      <span className="text-slate-500">
                        {svc.required_documents?.length || 0} {isTa ? "ஆவணங்கள்" : "docs"}
                      </span>
                    </div>

                    {/* 3 Direct Actions: Eligibility, Docs, Direct CSC Book (no service picker!) */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openModal(svc, "eligibility")}
                        className="px-2 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isTa ? "தகுதி" : "Eligibility"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openModal(svc, "documents")}
                        className="px-2 py-2 rounded-xl bg-[#EAF3FF] hover:bg-blue-100 border border-blue-200 text-[#0B2D55] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isTa ? "ஆவணம்" : "Docs"}</span>
                      </button>

                      <Link
                        href={directBookHref}
                        className="px-2 py-2 rounded-xl bg-[#FFB800] hover:bg-amber-400 text-[#0B2D55] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 shadow-xs transition-colors"
                      >
                        <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isTa ? "Book" : "Book CSC"}</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filteredEntries.length > visibleEntries.length && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="px-6 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs font-extrabold shadow-xs transition-colors inline-flex items-center gap-2"
            >
              <span>
                {isTa
                  ? `மேலும் ${filteredEntries.length - visibleEntries.length} சேவைகளைக் காட்டு`
                  : `Show All ${filteredEntries.length} Services & Schemes`}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Unified Service Action Modal (Eligibility + Docs + Instant Pre-selected CSC Booking) */}
      <ServiceActionModal
        service={modalService}
        isOpen={Boolean(modalService)}
        initialTab={modalTab}
        language={language}
        onClose={() => setModalService(null)}
      />
    </section>
  );
};
