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
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarCheck2,
  FileCheck2,
  Sparkles,
  CheckCircle2,
  LayoutGrid,
  List as ListIcon,
  Globe,
  Clock,
  MapPin,
  Landmark,
  SlidersHorizontal,
  X,
} from "lucide-react";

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
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const itemsPerPage = 12;

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const autoOpenedFlowRef = React.useRef<string>("");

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
    fetch("/api/public/services?pageSize=500&includeUpcoming=true", { cache: "no-store" })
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
      loadServices(false);
    }
    const onFocus = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadServices(true);
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("makkal-admin-sync");
        bc.onmessage = () => loadServices(true);
      } catch {
        bc = null;
      }
    }
    const poll = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadServices(true);
      }
    }, 60_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      bc?.close();
      clearInterval(poll);
    };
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

  const activeCategorySwitchList = useMemo(() => {
    const grp = serviceCategoryGroups.find((g) => g.id === selectedCategory);
    if (grp && grp.items.length > 0) return grp.items;
    return filteredServices.length > 0 ? filteredServices : publicServicesList;
  }, [serviceCategoryGroups, selectedCategory, filteredServices, publicServicesList]);

  React.useEffect(() => {
    const flow = searchParams.get("flow");
    const cat = searchParams.get("category") || "all";
    if (flow !== "eligibility") return;
    const flowKey = `${cat}:${flow}`;
    if (autoOpenedFlowRef.current === flowKey) return;
    const target = activeCategorySwitchList[0] || publicServicesList[0];
    if (target) {
      autoOpenedFlowRef.current = flowKey;
      setModalService(target);
      setModalTab("eligibility");
    }
  }, [searchParams, activeCategorySwitchList, publicServicesList]);

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage) || 1;
  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredServices.slice(start, start + itemsPerPage);
  }, [filteredServices, currentPage, itemsPerPage]);

  const activeExtraFiltersCount =
    (selectedDept !== "all" ? 1 : 0) + (feeFilter !== "all" ? 1 : 0);

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F8FD] lg:bg-[#F8FAFC]">
      <Header />

      {/* Mobile & Tablet (< lg): Compact Curved App Banner (Service cards appear immediately below) */}
      <section className="lg:hidden bg-gradient-to-br from-[#0B2D55] via-[#00529B] to-[#0077E6] text-white px-4 sm:px-6 pt-4 pb-5 rounded-b-[24px] shadow-md">
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4 text-[#FFB800]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight truncate">
                  {language === "ta" ? "தமிழ்நாடு அரசு சேவைகள்" : "Tamil Nadu Services"}
                </h1>
                <p className="text-[11px] sm:text-xs text-blue-100/90 truncate">
                  {language === "ta"
                    ? "தகுதி சரிபார்ப்பு, ஆவணங்கள் & CSC ஸ்லாட் முன்பதிவு"
                    : "Eligibility polls, checklists & nearby CSC slots"}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-extrabold shrink-0 tabular-nums">
              {filteredServices.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/documents"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">{language === "ta" ? "ஆவணப் பட்டியல்" : "Documents Guide"}</span>
            </Link>
            <Link
              href="/book"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#07152D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{language === "ta" ? "CSC முன்பதிவு" : "Book CSC Slot"}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Desktop / Laptop (lg+): UMANG-Style Civic Overview Header (Untouched) */}
      <section className="hidden lg:block bg-gradient-to-b from-[#EDF5FF] to-white border-b border-slate-200/80 py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white border border-blue-200/80 shadow-xs p-6 flex flex-row items-center justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0 max-w-3xl">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF3FF] border border-blue-200 flex items-center justify-center shrink-0">
                <Landmark className="w-7 h-7 text-[#00529B]" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <nav aria-label="Breadcrumb" className="text-[11px] font-bold text-[#00529B] uppercase tracking-wider flex items-center gap-1.5">
                  <Link href="/" className="hover:underline">
                    {language === "ta" ? "முகப்பு" : "Home"}
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page" className="text-slate-600">
                    {language === "ta" ? "அரசு சேவைகள்" : "Government Services"}
                  </span>
                </nav>
                <h1 className="text-3xl font-extrabold text-[#0B2D55] tracking-tight break-words leading-snug">
                  {language === "ta" ? "தமிழ்நாடு அரசு சேவைகள் வழிகாட்டி" : "Tamil Nadu Government Services Directory"}
                </h1>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {language === "ta"
                    ? "வருவாய்த் துறை, சமூக நலம், விவசாயம், கல்வி மற்றும் அடையாள அட்டைகளுக்கான அதிகாரப்பூர்வ வழிமுறைகள், தேவையான ஆவணங்கள் மற்றும் CSC ஸ்லாட் முன்பதிவு."
                    : "Verified eligibility rules, required documents checklists, step-by-step guides, and 5-minute held nearby CSC slot booking."}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#00529B] text-[10.5px] font-bold">
                    {language === "ta" ? "தகுதி சரிபார்ப்பு" : "Eligibility Polls"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold">
                    {language === "ta" ? "ஆவணப் பட்டியல்" : "Document Readiness"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10.5px] font-bold">
                    {language === "ta" ? "CSC ஆன்லைன் ஸ்லாட்" : "5-Min Held CSC Slot"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/documents"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B2D55] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <FileCheck2 className="w-4 h-4 text-[#00529B]" />
                <span>{language === "ta" ? "ஆவணப் பட்டியல்கள்" : "Documents Guide"}</span>
              </Link>
              <Link
                href="/book"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <CalendarCheck2 className="w-4 h-4 text-[#FFB800]" />
                <span>{language === "ta" ? "CSC ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-4 sm:py-6 lg:py-10 min-w-0">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">

          {/* Mobile & Tablet (< lg): Compact Search + Filter Drawer Toggle + Category Strip */}
          <div className="lg:hidden bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs mb-4 sm:mb-6 space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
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
                      ? "சேவை / சான்றிதழ் தேடுக..."
                      : "Search service or certificate..."
                  }
                  className="w-full h-11 pl-10 pr-8 rounded-xl border border-slate-300 text-sm text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0066CC]/30 focus:border-[#0066CC]"
                />
                {searchTerm && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchTerm("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                className={`h-11 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                  mobileFiltersOpen || activeExtraFiltersCount > 0
                    ? "bg-[#EAF3FF] border-[#1267C5] text-[#0B2D55]"
                    : "bg-slate-50 border-slate-300 text-slate-700"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#0066CC]" />
                <span>{language === "ta" ? "வடிகட்டி" : "Filter"}</span>
                {activeExtraFiltersCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#0066CC] text-white text-[10px] font-extrabold flex items-center justify-center">
                    {activeExtraFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {mobileFiltersOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 animate-slide-down">
                <select
                  aria-label={language === "ta" ? "துறை வடிகட்டி" : "Filter by department"}
                  value={selectedDept}
                  onChange={(e) => {
                    setSelectedDept(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-[#172B4D] bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {language === "ta" ? d.label_ta : d.label_en}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={language === "ta" ? "கட்டண வடிகட்டி" : "Filter by fee"}
                  value={feeFilter}
                  onChange={(e) => {
                    setFeeFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-[#172B4D] bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25"
                >
                  <option value="all">{language === "ta" ? "அனைத்து கட்டணங்களும்" : "All Fees"}</option>
                  <option value="free">{language === "ta" ? "இலவச சேவைகள் (₹0)" : "Free Services"}</option>
                  <option value="paid">{language === "ta" ? "அரசு கட்டண சேவைகள்" : "Government Fee"}</option>
                </select>
              </div>
            )}

            {/* Category Navigation Bar (< lg) */}
            <nav
              aria-label={language === "ta" ? "சேவை பிரிவுகள் பட்டியல்" : "Browse by Category"}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth snap-x pt-1 pb-0.5"
            >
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
                    className={`snap-start min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all active:scale-95 inline-flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? "bg-[#0B2D55] text-white border-[#0B2D55] shadow-2xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#1267C5]"
                    }`}
                  >
                    <span>
                      {c.num ? `${c.num}. ` : ""}
                      {language === "ta" ? c.label_ta : c.label_en}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isActive ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {c.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Desktop (lg+): Full 12-Col Filter Bar (Untouched) */}
          <div className="hidden lg:block bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-8 space-y-3">
            <div className="grid grid-cols-12 gap-4 items-center">
              <div className="col-span-5 relative min-w-0">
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
                  className="w-full min-h-[50px] pl-11 pr-4 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 focus:border-[#0066CC]"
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
                  className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 text-base text-[#172B4D] bg-white focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 font-medium"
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
                  className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 text-base text-[#172B4D] bg-white focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 font-medium"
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
                  className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 text-base text-[#172B4D] bg-white focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 font-medium"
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
              className="pt-3.5 border-t border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth snap-x pb-1"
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
                    className={`snap-start min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all active:scale-95 inline-flex items-center gap-1.5 shrink-0 ${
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

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-600 mb-6">
            <span>
              {language === "ta"
                ? `காட்டப்படும் சேவைகள்: ${filteredServices.length} சேவைகள் கண்டறியப்பட்டன`
                : `Showing ${filteredServices.length} verified government services`}
            </span>

            <div className="flex items-center gap-3">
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
                  className="text-[#00529B] hover:underline font-bold text-xs"
                >
                  {language === "ta" ? "அனைத்து வடிகட்டிகளையும் அழிக்க" : "Reset Filters"}
                </button>
              )}

              {/* UMANG-style Grid / List Switcher */}
              <div
                role="group"
                aria-label={language === "ta" ? "காட்சி முறை" : "View layout"}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                    viewMode === "grid"
                      ? "bg-[#EAF3FF] text-[#00529B]"
                      : "text-slate-600 hover:text-[#0B2D55]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{language === "ta" ? "கட்டம்" : "Grid"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                    viewMode === "list"
                      ? "bg-[#EAF3FF] text-[#00529B]"
                      : "text-slate-600 hover:text-[#0B2D55]"
                  }`}
                >
                  <ListIcon className="w-3.5 h-3.5" />
                  <span>{language === "ta" ? "பட்டியல்" : "List"}</span>
                </button>
              </div>
            </div>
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
            <div className="space-y-8">
              {serviceCategoryGroups
                .filter((group) => group.items.length > 0)
                .map((group) => {
                  const isCollapsed = Boolean(collapsedGroups[group.id]);
                  return (
                    <section
                      key={group.id}
                      aria-labelledby={`cat-heading-${group.id}`}
                      className="space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="px-2 py-1 rounded-lg bg-[#00529B] text-white text-xs font-extrabold leading-none shrink-0">
                              {group.num}
                            </span>
                            <div className="min-w-0">
                              <h2
                                id={`cat-heading-${group.id}`}
                                className="text-base sm:text-lg font-extrabold text-[#0B2D55] leading-snug"
                              >
                                {language === "ta" ? group.label_ta : group.label_en}
                              </h2>
                              <p className="text-[11px] font-medium text-slate-500 font-tamil">
                                {language === "ta" ? group.label_en : group.label_ta}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleGroupCollapse(group.id)}
                            aria-expanded={!isCollapsed}
                            className="sm:hidden px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <span>
                              {isCollapsed
                                ? language === "ta"
                                  ? "விரிவாக்கு"
                                  : "Expand"
                                : language === "ta"
                                ? "சுருக்கு"
                                : "Collapse"}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isCollapsed ? "" : "rotate-180"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#00529B] text-[11px] font-bold whitespace-nowrap">
                            {group.items.length}{" "}
                            {language === "ta" ? "சேவைகள் & திட்டங்கள்" : "Services & Schemes"}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCategory(group.id);
                              setCurrentPage(1);
                            }}
                            className="text-xs font-extrabold text-[#00529B] hover:underline whitespace-nowrap"
                          >
                            {language === "ta" ? "இதை மட்டும் பார் →" : "Focus →"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleGroupCollapse(group.id)}
                            aria-expanded={!isCollapsed}
                            className="hidden sm:inline-flex px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 items-center gap-1 transition-colors"
                          >
                            <span>
                              {isCollapsed
                                ? language === "ta"
                                  ? "விரிவாக்கு"
                                  : "Expand"
                                : language === "ta"
                                ? "சுருக்கு"
                                : "Collapse"}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isCollapsed ? "" : "rotate-180"
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {!isCollapsed && (
                        <div
                          className={
                            viewMode === "list"
                              ? "space-y-3"
                              : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                          }
                        >
                          {group.items.map((service) => (
                            <ServiceCard
                              key={`${group.id}-${service.id || service.slug}`}
                              service={service}
                              language={language}
                              viewMode={viewMode}
                              className="w-full"
                              onQuickAction={(srv, tab) => {
                                setModalService(srv);
                                setModalTab(tab);
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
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
              <div
                className={
                  viewMode === "list"
                    ? "space-y-3"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                }
              >
                {paginatedServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    language={language}
                    viewMode={viewMode}
                    className="w-full"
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
          <div className="mt-10 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-[#0B2D55] mb-0.5">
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
              <FileCheck2 className="w-5 h-5 text-[#00529B] shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-[#0B2D55] mb-0.5">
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
                <div className="font-extrabold text-[#0B2D55] mb-0.5">
                  {language === "ta" ? "3. CSC ஸ்லாட் முன்பதிவு" : "3. Book Verified CSC Slot"}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {language === "ta"
                    ? "அருகிலுள்ள CSC மையத்தில் 5 நிமிட ஆன்லைன் ஸ்லாட் முன்பதிவு செய்யலாம்."
                    : "Hold an approved nearby CSC desk seat for 5 minutes and track approval live."}
                </p>
              </div>
            </div>
          </div>

          {/* UMANG-Style Department & Citizen Helpline Details Panel */}
          <div className="mt-8 rounded-2xl bg-[#EDF5FF] border border-blue-200/80 p-5 sm:p-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 rounded-full bg-[#00529B]" />
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0B2D55]">
                    {language === "ta"
                      ? "அரசு சேவை & CSC உதவி விவரங்கள்"
                      : "Citizen Helpdesk & Portal Details"}
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <Link
                    href="/book"
                    className="bg-white rounded-xl border border-blue-100 p-3.5 flex items-center gap-3 hover:border-[#00529B] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#EAF3FF] flex items-center justify-center shrink-0">
                      <CalendarCheck2 className="w-4 h-4 text-[#00529B]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-bold text-slate-500">
                        {language === "ta" ? "CSC ஸ்லாட் முன்பதிவு" : "Online CSC Slot"}
                      </div>
                      <div className="font-extrabold text-[#0B2D55] truncate">
                        {language === "ta" ? "5 நிமிட ஆன்லைன் ஹோல்ட்" : "5-Min Desk Hold (Free)"}
                      </div>
                    </div>
                  </Link>
                  <a
                    href="https://www.tnesevai.tn.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white rounded-xl border border-blue-100 p-3.5 flex items-center gap-3 hover:border-[#00529B] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#EAF3FF] flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4 text-[#00529B]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-bold text-slate-500">
                        {language === "ta" ? "அதிகாரப்பூர்வ தளம்" : "Official Portal"}
                      </div>
                      <div className="font-extrabold text-[#00529B] truncate">tnesevai.tn.gov.in</div>
                    </div>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xs space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#00529B] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-extrabold text-[#0B2D55]">
                      {language === "ta" ? "CSC மைய வேலை நேரம்:" : "Standard CSC Working Hours:"}
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {language === "ta"
                        ? "திங்கள் முதல் சனி • காலை 09:30 – மாலை 06:30 (IST)"
                        : "Monday to Saturday • 09:30 AM – 06:30 PM (IST)"}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                  <MapPin className="w-4 h-4 text-[#00529B] shrink-0 mt-0.5" />
                  <div className="flex-1 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-[#0B2D55]">
                        {language === "ta" ? "அருகிலுள்ள CSC மையம்:" : "Find Approved CSC Centres:"}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {language === "ta" ? "தமிழ்நாடு முழுவதும் 38 மாவட்டங்கள்" : "All 38 Tamil Nadu Districts"}
                      </div>
                    </div>
                    <Link
                      href="/csc-centres"
                      className="px-3 py-1.5 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-[11px] font-bold whitespace-nowrap transition-colors"
                    >
                      {language === "ta" ? "மையம் பார்" : "View Centres"}
                    </Link>
                  </div>
                </div>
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
        switchableServices={activeCategorySwitchList}
        onSwitchService={(srv) => setModalService(srv)}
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
