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
  CheckCircle2,
  Clock,
  Gift,
  IndianRupee,
  Info,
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

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isTa ? "சேவை தேடுக..." : "Filter services or schemes..."}
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 text-base font-medium text-[#172B4D] placeholder:text-slate-400 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>

            <Link
              href="/services"
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#0B2D55] transition-colors shrink-0"
            >
              <span>{isTa ? "அனைத்து சேவைகளும்" : "Full Directory"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Dynamic Category Filter Pills */}
        {categoryTabs.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth snap-x pb-1">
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
                  className={`snap-start px-3.5 py-2 min-h-[40px] rounded-full text-xs font-bold whitespace-nowrap border transition-all active:scale-95 inline-flex items-center gap-1.5 ${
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
          <div key={activeCategory} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 animate-fade-up">
            {visibleEntries.map((entry) => {
              const svc = entry.asService;
              const isScheme = entry.kind === "scheme";
              const detailHref = isScheme ? `/schemes/${svc.slug}` : `/services/${svc.slug}`;

              return (
                <article
                  key={`${entry.kind}-${svc.id || svc.slug}`}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs card-hover-shadow hover:border-[#00529B] flex flex-col justify-between gap-3 relative overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`px-2.5 py-1 rounded text-[10px] font-extrabold uppercase tracking-wider leading-snug line-clamp-1 min-w-0 ${
                          isScheme
                            ? "bg-[#D97706] text-white"
                            : svc.is_popular
                            ? "bg-[#EA580C] text-white"
                            : "bg-[#EAF3FF] text-[#00529B]"
                        }`}
                      >
                        {isScheme ? (
                          <span className="inline-flex items-center gap-1">
                            <Gift className="w-3 h-3" />
                            <span>{isTa ? "நலத்திட்டம்" : "SCHEME"}</span>
                          </span>
                        ) : svc.is_popular ? (
                          <span>{isTa ? "பிரபலமானது" : "POPULAR"}</span>
                        ) : (
                          <span>{isTa ? svc.category_ta || svc.category_en : svc.category_en}</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => openModal(svc, "eligibility")}
                        aria-label={isTa ? "சேவை விவரம் மற்றும் தகுதி" : "Quick service info & eligibility"}
                        title={isTa ? "தகுதி & விவரம்" : "Quick Info & Eligibility"}
                        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-[#EAF3FF] text-slate-600 hover:text-[#00529B] inline-flex items-center justify-center transition-colors shrink-0"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <Link href={detailHref} className="group/title block">
                        <h3 className="text-[15px] font-extrabold text-[#0B2D55] group-hover/title:text-[#00529B] transition-colors leading-snug line-clamp-2">
                          {isTa ? svc.title_ta : svc.title_en}
                        </h3>
                      </Link>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {isTa ? svc.short_desc_ta : svc.short_desc_en}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold min-w-0">
                        <IndianRupee className="w-3 h-3 shrink-0" />
                        <span className="leading-snug line-clamp-1">
                          {isTa ? svc.fee_ta : svc.fee_en}
                        </span>
                      </span>
                      <span className="text-slate-500 inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{svc.required_documents?.length || 0} {isTa ? "ஆவணம்" : "docs"}</span>
                      </span>
                    </div>

                    {/* Unified Scheme-Style Action Bar for BOTH Services & Welfare Schemes */}
                    <Link
                      href={isScheme ? `/schemes/${svc.slug}#scheme-workflow` : `/services/${svc.slug}#service-workflow`}
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#00529B] hover:bg-[#0B2D55] active:scale-[0.98] text-white text-xs font-extrabold inline-flex items-center justify-center text-center leading-snug gap-2 shadow-2xs transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#FFB800] shrink-0" />
                      <span>
                        {isTa
                          ? "தகுதி & ஆவணம் சரிபார்த்து Book செய்க"
                          : "Check Eligibility & Book CSC"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#FFB800] shrink-0" />
                    </Link>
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
