"use client";

import React, { useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import type { GovernmentService } from "@/types/service";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { BrandLoader } from "@/components/shared/BrandLoader";
import { Button } from "@/components/ui/Button";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

interface ServicesDirectoryClientProps {
  initialServices?: GovernmentService[];
}

function ServicesDirectoryContent({ initialServices }: ServicesDirectoryClientProps) {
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
  const itemsPerPage = 6;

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

  const categories = [
    { id: "all", label_en: "All Categories", label_ta: "அனைத்து பிரிவுகளும்" },
    { id: "services", label_en: "Certificates & Revenue", label_ta: "சான்றிதழ்கள் & வருவாய்" },
    { id: "schemes", label_en: "Welfare & Scholarships", label_ta: "நலத்திட்டங்கள் & உதவித்தொகை" },
  ];

  const isPubliclyListedStatus = (status?: string) =>
    !status ||
    status === "published" ||
    status === "pending_verification" ||
    status === "verified";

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
    return servicesList.filter((service) => {
      if (!isPubliclyListedStatus(service.status)) return false;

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
        selectedCategory === "all" || service.category_id === selectedCategory;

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
  }, [servicesList, searchTerm, selectedCategory, selectedDept, feeFilter, sectionFilter]);

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage) || 1;
  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredServices.slice(start, start + itemsPerPage);
  }, [filteredServices, currentPage, itemsPerPage]);

  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFC]">
      <Header />

      <main id="main-content" className="flex-1 py-10 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              <Link href="/" className="hover:text-secondary">
                {language === "ta" ? "முகப்பு" : "Home"}
              </Link>{" "}
              <span aria-hidden="true">/</span>{" "}
              <span aria-current="page">{language === "ta" ? "அரசு சேவைகள்" : "Government Services"}</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight break-words">
              {language === "ta" ? "தமிழ்நாடு அரசு சேவைகள் வழிகாட்டி" : "Tamil Nadu Government Services Directory"}
            </h1>
            <p className="text-slate-600 mt-2 max-w-3xl text-sm sm:text-base">
              {language === "ta"
                ? "வருவாய்த் துறை, சமூக நலம், விவசாயம், கல்வி மற்றும் அடையாள அட்டைகளுக்கான அதிகாரப்பூர்வ வழிமுறைகள், தேவையான ஆவணங்கள் மற்றும் இணையதள இணைப்புகள்."
                : "Explore verified application procedures, eligibility criteria, document checklists, and official government portal links for Tamil Nadu citizens."}
            </p>
          </div>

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
            <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center">
              <BrandLoader
                size="md"
                label="MAKKAL AI"
                sublabel={
                  language === "ta"
                    ? "சரிபார்க்கப்பட்ட அரசு சேவைகள் ஏற்றப்படுகின்றன..."
                    : "Loading verified government services..."
                }
              />
            </div>
          ) : loadError && servicesList.length === 0 ? (
            <EmptyState
              title={language === "ta" ? "சேவைகளை ஏற்ற முடியவில்லை" : "Unable to Load Services"}
              description={loadError}
              actionText={language === "ta" ? "மீண்டும் முயற்சிக்கவும்" : "Retry"}
              onAction={() => loadServices(false)}
            />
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {paginatedServices.map((service) => (
                  <ServiceCard key={service.id} service={service} language={language} />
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
        </div>
      </main>

      <Footer />
    </div>
  );
}

export function ServicesDirectoryClient({ initialServices }: ServicesDirectoryClientProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] p-6">
          <BrandLoader size="md" label="MAKKAL AI" sublabel="Loading government services..." />
        </div>
      }
    >
      <ServicesDirectoryContent initialServices={initialServices} />
    </Suspense>
  );
}
