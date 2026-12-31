"use client";

import React, { useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import {
  CORE_SERVICE_CATEGORIES,
  filterCustomAdminCategories,
  matchServicesForCoreCategory,
} from "@/lib/services/category-taxonomy";
import type { GovernmentService, ServiceCategory } from "@/types/service";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { ServiceActionModal, type ServiceModalTab } from "@/components/shared/ServiceActionModal";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/Button";
import { Search, ChevronLeft, ChevronRight, CalendarCheck2, FileCheck2, Sparkles, CheckCircle2 } from "lucide-react";

interface ServicesDirectoryClientProps {
  initialServices?: GovernmentService[];
  initialCategories?: ServiceCategory[];
}

function ServicesDirectoryContent({ initialServices, initialCategories }: ServicesDirectoryClientProps) {
  const { language } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialCategory = searchParams.get("category") || "all";
  const initialFilter = searchParams.get("filter") || "";

  const hasInitialData = Array.isArray(initialServices);

  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [feeFilter, setFeeFilter] = useState<string>("all");
  const [sectionFilter, setSectionFilter] = useState<string>(initialFilter);
  const [currentPage, setCurrentPage] = useState(1);
  const [servicesList, setServicesList] = useState<GovernmentService[]>(
    hasInitialData ? initialServices : []
  );
  const [isLoading, setIsLoading] = useState(!hasInitialData);
  const [loadError, setLoadError] = useState("");
  const [modalService, setModalService] = useState<GovernmentService | null>(null);
  const [modalTab, setModalTab] = useState<ServiceModalTab>("eligibility");
  const itemsPerPage = 12;

  React.useEffect(() => {
    setSearchTerm(searchParams.get("q") || "");
    const cat = searchParams.get("category");
    if (cat) setSelectedCategory(cat);
    setSectionFilter(searchParams.get("filter") || "");
    setCurrentPage(1);
  }, [searchParams]);

  const loadServices = React.useCallback((silent = false) => {
    let active = true;
    if (!silent) setIsLoading(true);
    setLoadError("");
    fetch("/api/public/services?pageSize=100&includeUpcoming=true")
      .then((res) => res.json())
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) {
          setServicesList(res.data);
        } else if (!silent) {
          setLoadError(res?.message || "Unable to load services.");
        }
      })
      .catch(() => {
        if (active && !silent) setLoadError("Unable to load services right now.");
      })
      .finally(() => {
        if (active && !silent) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (!hasInitialData) {
      return loadServices(false);
    }
    return undefined;
  }, [hasInitialData, loadServices]);

  const isPubliclyListedStatus = (status?: string) =>
    !status ||
    status === "published" ||
    status === "pending_verification" ||
    status === "verified";

  const publicServicesList = useMemo(
    () => servicesList.filter((s) => isPubliclyListedStatus(s.status)),
    [servicesList]
  );

  const serviceCategoryGroups = useMemo(() => {
    const customCats = filterCustomAdminCategories(initialCategories || [], publicServicesList);
    const groups: Array<{
      id: string;
      num: string;
      label_en: string;
      label_ta: string;
      items: GovernmentService[];
    }> = [];

    for (const def of CORE_SERVICE_CATEGORIES) {
      const matched = matchServicesForCoreCategory(def, publicServicesList, customCats);
      // Skip pure navigation-only tiles (Grievance/CSC/AI Learning) unless they have related service/scheme items
      if (["grievance", "csc", "ai-learning"].includes(def.id) && matched.length === 0) {
        continue;
      }
      groups.push({
        id: def.id,
        num: String(groups.length + 1).padStart(2, "0"),
        label_en: def.title_en,
        label_ta: def.title_ta,
        items: matched,
      });
    }

    customCats.forEach((cat) => {
      const matched = publicServicesList.filter(
        (svc) =>
          svc.category_id === cat.id ||
          svc.category_id === cat.slug ||
          (svc.category_en && svc.category_en.toLowerCase() === cat.name_en.toLowerCase())
      );
      groups.push({
        id: cat.id,
        num: String(groups.length + 1).padStart(2, "0"),
        label_en: cat.name_en,
        label_ta: cat.name_ta || cat.name_en,
        items: matched,
      });
    });

    return groups;
  }, [initialCategories, publicServicesList]);

  const categories = useMemo(
    () => [
      {
        id: "all",
        num: "",
        label_en: "All Categories",
        label_ta: "அனைத்து பிரிவுகளும்",
        count: publicServicesList.length,
      },
      ...serviceCategoryGroups.map((g) => ({
        id: g.id,
        num: g.num,
        label_en: g.label_en,
        label_ta: g.label_ta,
        count: g.items.length,
      })),
    ],
    [publicServicesList.length, serviceCategoryGroups]
  );

  const departments = useMemo(() => {
    const deptMap = new Map<string, { label_en: string; label_ta: string }>();
    for (const service of servicesList) {
      if (!isPubliclyListedStatus(service.status)) continue;
      if (service.department_en && !deptMap.has(service.department_en)) {
        deptMap.set(service.department_en, {
          label_en: service.department_en,
          label_ta: service.department_ta || service.department_en,
        });
      }
    }
    return [
      { id: "all", label_en: "All Departments", label_ta: "அனைத்து துறைகளும்" },
      ...Array.from(deptMap.entries()).map(([id, labels]) => ({ id, ...labels })),
    ];
  }, [servicesList]);

  const filteredServices = useMemo(() => {
    const selectedGroup =
      selectedCategory === "all"
        ? null
        : serviceCategoryGroups.find((g) => g.id === selectedCategory) || null;
    const allowedKeys = selectedGroup
      ? new Set(selectedGroup.items.map((item) => item.slug || item.id))
      : null;

    return publicServicesList.filter((service) => {
      const isComingSoon =
        service.status === "pending_verification" || service.status === "verified";

      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        service.title_en.toLowerCase().includes(q) ||
        service.title_ta.toLowerCase().includes(q) ||
        service.department_en.toLowerCase().includes(q) ||
        service.department_ta.toLowerCase().includes(q) ||
        service.short_desc_en.toLowerCase().includes(q) ||
        service.short_desc_ta.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === "all" ||
        (allowedKeys
          ? allowedKeys.has(service.slug || service.id)
          : service.category_id === selectedCategory);

      const matchesDept =
        selectedDept === "all" || service.department_en === selectedDept;

      const matchesFee =
        feeFilter === "all" ||
        (!isComingSoon &&
          ((feeFilter === "free" && service.fee_amount === 0) ||
            (feeFilter === "paid" && service.fee_amount > 0)));

      const matchesSectionFilter =
        !sectionFilter ||
        (sectionFilter === "eligibility" && Array.isArray(service.eligibility_en) && service.eligibility_en.length > 0) ||
        (sectionFilter === "documents" && Array.isArray(service.required_documents) && service.required_documents.length > 0) ||
        (sectionFilter === "steps" && Array.isArray(service.steps) && service.steps.length > 0);

      return matchesSearch && matchesCategory && matchesDept && matchesFee && matchesSectionFilter;
    });
  }, [
    publicServicesList,
    serviceCategoryGroups,
    searchTerm,
    selectedCategory,
    selectedDept,
    feeFilter,
    sectionFilter,
  ]);

  const showGroupedByCategory =
    selectedCategory === "all" &&
    !searchTerm.trim() &&
    selectedDept === "all" &&
    feeFilter === "all" &&
    !sectionFilter;

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage) || 1;
  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredServices.slice(start, start + itemsPerPage);
  }, [filteredServices, currentPage, itemsPerPage]);

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <Header />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 uppercase tracking-wider flex items-center gap-1.5">
              <Link href="/" className="hover:text-white">
                {language === "ta" ? "முகப்பு" : "Home"}
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-amber-300">
                {language === "ta" ? "அரசு சேவைகள்" : "Government Services"}
              </span>
            </nav>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight break-words">
              {language === "ta" ? "தமிழ்நாடு அரசு சேவைகள் வழிகாட்டி" : "Tamil Nadu Government Services Directory"}
            </h1>
            <p className="text-blue-100/90 text-sm sm:text-base leading-relaxed">
              {language === "ta"
                ? "வருவாய்த் துறை, சமூக நலம், விவசாயம், கல்வி மற்றும் அடையாள அட்டைகளுக்கான அதிகாரப்பூர்வ வழிமுறைகள், தேவையான ஆவணங்கள் மற்றும் CSC ஸ்லாட் முன்பதிவு."
                : "Verified application procedures, interactive eligibility checks, document checklists, and instant nearby CSC online slot booking."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/documents"
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <FileCheck2 className="w-4 h-4 text-emerald-300" />
              <span>{language === "ta" ? "ஆவணப் பட்டியல்கள்" : "Documents Guide"}</span>
            </Link>
            <Link
              href="/book"
              className="px-4 py-2.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <CalendarCheck2 className="w-4 h-4" />
              <span>{language === "ta" ? "CSC ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}</span>
            </Link>
          </div>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-8 sm:py-10 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm mb-8 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
              <div className="md:col-span-5 relative min-w-0">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  aria-label={language === "ta" ? "அரசு சேவைகளைத் தேடுக" : "Search government services"}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder={
                    language === "ta"
                      ? "சேவை அல்லது சான்றிதழின் பெயரைத் தேடுக..."
                      : "Search by service name, certificate, or department..."
                  }
                  className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </div>

              <div className="md:col-span-3 min-w-0">
                <select
                  aria-label={language === "ta" ? "பிரிவு வடிகட்டி" : "Filter by category"}
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {language === "ta" ? c.label_ta : c.label_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 min-w-0">
                <select
                  aria-label={language === "ta" ? "துறை வடிகட்டி" : "Filter by department"}
                  value={selectedDept}
                  onChange={(e) => {
                    setSelectedDept(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {language === "ta" ? d.label_ta : d.label_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 min-w-0">
                <select
                  aria-label={language === "ta" ? "கட்டண வடிகட்டி" : "Filter by fee"}
                  value={feeFilter}
                  onChange={(e) => {
                    setFeeFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
                >
                  <option value="all">{language === "ta" ? "அனைத்து கட்டணங்களும்" : "All Fees"}</option>
                  <option value="free">{language === "ta" ? "இலவச சேவைகள் (₹0)" : "Free Services"}</option>
                  <option value="paid">{language === "ta" ? "அரசு கட்டண சேவைகள்" : "Government Fee"}</option>
                </select>
              </div>
            </div>

            {/* Category Navigation Menu Bar */}
            <nav
              aria-label={language === "ta" ? "சேவை பிரிவுகள் பட்டியல்" : "Browse by Category"}
              className="pt-3.5 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-1"
            >
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0 pr-1">
                {language === "ta" ? "பிரிவுகள்:" : "Categories:"}
              </span>
              {categories.map((c) => {
                const isActive = selectedCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      setSelectedCategory(c.id);
                      setCurrentPage(1);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all inline-flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? "bg-[#0B2D55] text-white border-[#0B2D55] shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#1267C5] hover:bg-[#EAF3FF]/60 hover:text-[#0B2D55]"
                    }`}
                  >
                    <span>
                      {c.num ? `${c.num}. ` : ""}
                      {language === "ta" ? c.label_ta : c.label_en}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {c.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 mb-6">
            <span>
              {language === "ta"
                ? `காட்டப்படும் சேவைகள்: ${filteredServices.length} சேவைகள் கண்டறியப்பட்டன`
                : `Showing ${filteredServices.length} verified government services`}
            </span>
            {(searchTerm || selectedCategory !== "all" || selectedDept !== "all" || feeFilter !== "all" || sectionFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("all");
                  setSelectedDept("all");
                  setFeeFilter("all");
                  setSectionFilter("");
                  setCurrentPage(1);
                }}
                className="text-secondary hover:underline font-bold text-xs"
              >
                {language === "ta" ? "அனைத்து வடிகட்டிகளையும் அழிக்க" : "Reset Filters"}
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-56 rounded-2xl bg-white border border-slate-200 p-5 space-y-3 animate-pulse">
                  <div className="h-4 w-28 bg-slate-200 rounded-full" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : loadError && servicesList.length === 0 ? (
            <EmptyState
              title={language === "ta" ? "சேவைகளை ஏற்ற முடியவில்லை" : "Unable to Load Services"}
              description={loadError}
              actionText={language === "ta" ? "மீண்டும் முயற்சிக்கவும்" : "Retry"}
              onAction={() => loadServices(false)}
            />
          ) : showGroupedByCategory ? (
            <div className="space-y-10">
              {serviceCategoryGroups
                .filter((group) => group.items.length > 0)
                .map((group) => (
                  <section
                    key={group.id}
                    aria-labelledby={`cat-heading-${group.id}`}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-200">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-1 rounded-lg bg-[#0B2D55] text-white text-xs font-extrabold leading-none">
                          {group.num}
                        </span>
                        <div>
                          <h2
                            id={`cat-heading-${group.id}`}
                            className="text-lg sm:text-xl font-extrabold text-[#0B2D55]"
                          >
                            {language === "ta" ? group.label_ta : group.label_en}
                          </h2>
                          <p className="text-[11px] font-medium text-slate-500 font-tamil">
                            {language === "ta" ? group.label_en : group.label_ta}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#1267C5] text-xs font-bold">
                          {group.items.length}{" "}
                          {language === "ta" ? "சேவைகள் & திட்டங்கள்" : "Services & Schemes"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(group.id);
                            setCurrentPage(1);
                          }}
                          className="text-xs font-extrabold text-[#1267C5] hover:underline"
                        >
                          {language === "ta" ? "இதை மட்டும் பார் →" : "Focus Category →"}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                      {group.items.map((service) => (
                        <ServiceCard
                          key={`${group.id}-${service.id || service.slug}`}
                          service={service}
                          language={language}
                          onQuickAction={(srv, tab) => {
                            setModalService(srv);
                            setModalTab(tab);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <EmptyState
              title={language === "ta" ? "சேவைகள் எதுவும் காணப்படவில்லை" : "No Services Found"}
              description={
                language === "ta"
                  ? "தேடல் சொற்களை மாற்றவும் அல்லது எங்கள் AI வழிகாட்டியிடம் கேட்கவும்."
                  : "We couldn't find services matching your criteria. Try different keywords or ask our AI Assistant."
              }
              actionText={language === "ta" ? "AI வழிகாட்டியிடம் கேட்க" : "Ask MAKKAL AI"}
              onAction={() => router.push("/assistant")}
            />
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {paginatedServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    language={language}
                    onQuickAction={(srv, tab) => {
                      setModalService(srv);
                      setModalTab(tab);
                    }}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav aria-label={language === "ta" ? "பக்க எண்கள்" : "Pagination"} className="flex flex-wrap items-center justify-center gap-2 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex items-center space-x-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{language === "ta" ? "முந்தையது" : "Previous"}</span>
                  </Button>

                  <div className="flex flex-wrap items-center justify-center gap-1 px-2">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        aria-label={`${language === "ta" ? "பக்கம்" : "Page"} ${i + 1}`}
                        aria-current={currentPage === i + 1 ? "page" : undefined}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                          currentPage === i + 1
                            ? "bg-secondary text-white shadow-sm"
                            : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex items-center space-x-1"
                  >
                    <span>{language === "ta" ? "அடுத்தது" : "Next"}</span>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </nav>
              )}
            </div>
          )}

          {/* Citizen 3-Step Service Workflow Strip */}
          <div className="mt-10 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900 mb-0.5">
                  {language === "ta" ? "1. உடனடி தகுதி சரிபார்ப்பு" : "1. Check Service Eligibility"}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {language === "ta"
                    ? "எந்த சேவையையும் தொட்டு 3 வினாடிகளில் தகுதி விதிகளைச் சரிபார்க்கலாம்."
                    : "Tap any service card to confirm age, income, and residency criteria immediately."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileCheck2 className="w-5 h-5 text-[#0066CC] shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900 mb-0.5">
                  {language === "ta" ? "2. தேவையான ஆவணங்கள் தயார்" : "2. Prepare Verified Checklist"}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {language === "ta"
                    ? "கட்டாய & விருப்ப ஆவணங்களை முன்னதாகவே சரிபார்த்து நிராகரிப்பைத் தவிர்க்கலாம்."
                    : "Review mandatory scans and file rules upfront to prevent Tahsildar/e-Sevai rejections."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900 mb-0.5">
                  {language === "ta" ? "3. CSC ஸ்லாட் அல்லது அதிகாரப்பூர்வ தளம்" : "3. Book CSC or Apply Online"}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {language === "ta"
                    ? "அருகிலுள்ள CSC மையத்தில் 5 நிமிட ஆன்லைன் ஸ்லாட் பதிவு செய்யலாம் அல்லது tnesevai தளத்தில் விண்ணப்பிக்கலாம்."
                    : "Hold a nearby CSC slot for 5 minutes or apply directly on the verified official portal."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ServiceActionModal
        service={modalService}
        isOpen={Boolean(modalService)}
        initialTab={modalTab}
        language={language}
        onClose={() => setModalService(null)}
      />

      <Footer />
    </div>
  );
}

export function ServicesDirectoryClient({
  initialServices,
  initialCategories,
}: ServicesDirectoryClientProps) {
  return (
    <Suspense fallback={null}>
      <ServicesDirectoryContent
        initialServices={initialServices}
        initialCategories={initialCategories}
      />
    </Suspense>
  );
}
