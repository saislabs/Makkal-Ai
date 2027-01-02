"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import type { GovernmentScheme } from "@/types/service";
import { SchemeCard } from "@/components/shared/SchemeCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Search, CalendarCheck2, GraduationCap, Briefcase, Sparkles } from "lucide-react";

interface SchemesDirectoryClientProps {
  initialSchemes?: GovernmentScheme[];
}

export function SchemesDirectoryClient({ initialSchemes }: SchemesDirectoryClientProps) {
  const { language } = useLanguage();
  const router = useRouter();
  const hasInitialData = Array.isArray(initialSchemes);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [schemesList, setSchemesList] = useState<GovernmentScheme[]>(
    hasInitialData ? initialSchemes : []
  );
  const [isLoading, setIsLoading] = useState(!hasInitialData);
  const [loadError, setLoadError] = useState("");

  const loadSchemes = React.useCallback((silent = false) => {
    let active = true;
    if (!silent) setIsLoading(true);
    setLoadError("");
    fetch("/api/public/schemes", { cache: "no-store" })
      .then((res) => res.json())
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) {
          setSchemesList(res.data);
        } else if (!silent) {
          setLoadError(res?.message || "Unable to load welfare schemes.");
        }
      })
      .catch(() => {
        if (active && !silent) setLoadError("Unable to load welfare schemes right now.");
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
      loadSchemes(false);
    }
    const onFocus = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadSchemes(true);
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("makkal-admin-sync");
        bc.onmessage = () => loadSchemes(true);
      } catch {
        bc = null;
      }
    }
    const poll = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadSchemes(true);
      }
    }, 60_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      bc?.close();
      clearInterval(poll);
    };
  }, [hasInitialData, loadSchemes]);

  const departments = useMemo(() => {
    const map = new Map<string, { label_en: string; label_ta: string }>();
    for (const s of schemesList) {
      if (s.status && s.status !== "published") continue;
      if (s.department_en && !map.has(s.department_en)) {
        map.set(s.department_en, {
          label_en: s.department_en,
          label_ta: s.department_ta || s.department_en,
        });
      }
    }
    return [
      { id: "all", label_en: "All Departments", label_ta: "அனைத்து துறைகளும்" },
      ...Array.from(map.entries()).map(([id, labels]) => ({ id, ...labels })),
    ];
  }, [schemesList]);

  const filteredSchemes = useMemo(() => {
    return schemesList.filter((s) => {
      if (s.status && s.status !== "published") return false;
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        s.title_en.toLowerCase().includes(q) ||
        s.title_ta.toLowerCase().includes(q) ||
        s.benefit_en.toLowerCase().includes(q) ||
        s.benefit_ta.toLowerCase().includes(q) ||
        s.target_audience_en.toLowerCase().includes(q) ||
        s.target_audience_ta.toLowerCase().includes(q);

      const matchesDept = selectedDept === "all" || s.department_en === selectedDept;

      return matchesSearch && matchesDept;
    });
  }, [schemesList, searchTerm, selectedDept]);

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <Header />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 uppercase tracking-wider flex items-center gap-1.5">
              <Link href="/" className="hover:text-white">
                {language === "ta" ? "முகப்பு" : "Home"}
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-amber-300">
                {language === "ta" ? "அரசு நலத்திட்டங்கள்" : "Government Schemes"}
              </span>
            </nav>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight break-words">
              {language === "ta"
                ? "தமிழ்நாடு அரசின் முக்கிய மக்கள் நலத்திட்டங்கள்"
                : "Tamil Nadu Public Welfare Schemes Directory"}
            </h1>
            <p className="text-blue-100/90 text-sm sm:text-base leading-relaxed">
              {language === "ta"
                ? "கலைஞர் மகளிர் உரிமைத் திட்டம் (KMUT), புதுமைப் பெண், தமிழ்ப் புதல்வன் உள்ளிட்ட அரசின் முக்கிய மக்கள் நலத்திட்டங்களின் தகுதிகள், பயன்கள் மற்றும் விண்ணப்பிக்கும் நெறிமுறைகள்."
                : "Official guidelines, target beneficiaries, monthly financial benefits, and eligibility checklists for key Tamil Nadu welfare programs."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/scholarships"
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <GraduationCap className="w-4 h-4 text-amber-300" />
              <span>{language === "ta" ? "கல்வி உதவித்தொகை" : "Scholarships"}</span>
            </Link>
            <Link
              href="/jobs"
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-emerald-300" />
              <span>{language === "ta" ? "அரசு வேலைகள்" : "Govt Jobs"}</span>
            </Link>
            <Link
              href="/book"
              className="px-4 py-2.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <CalendarCheck2 className="w-4 h-4" />
              <span>{language === "ta" ? "CSC முன்பதிவு" : "Book CSC Slot"}</span>
            </Link>
          </div>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-8 sm:py-10 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm mb-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
              <div className="md:col-span-8 relative min-w-0">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  aria-label={language === "ta" ? "அரசு நலத்திட்டங்களைத் தேடுக" : "Search welfare schemes"}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    language === "ta"
                      ? "திட்டத்தின் பெயரைத் தேடுக (எ.கா. புதுமைப் பெண், மகளிர் உரிமை)..."
                      : "Search scheme name (e.g. Pudhumai Penn, Kalaignar Magalir)..."
                  }
                  className="w-full min-h-[50px] pl-11 pr-4 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 focus:border-[#0066CC]"
                />
              </div>

              <div className="md:col-span-4 min-w-0">
                <select
                  aria-label={language === "ta" ? "துறை வடிகட்டி" : "Filter schemes by department"}
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 text-base text-[#172B4D] bg-white focus:outline-none focus:ring-4 focus:ring-[#0066CC]/15 font-medium"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {language === "ta" ? d.label_ta : d.label_en}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-52 rounded-2xl bg-white border border-slate-200 p-6 space-y-3 animate-pulse">
                  <div className="h-4 w-32 bg-slate-200 rounded-full" />
                  <div className="h-5 w-4/5 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : loadError && schemesList.length === 0 ? (
            <EmptyState
              title={language === "ta" ? "திட்டங்களை ஏற்ற முடியவில்லை" : "Unable to Load Schemes"}
              description={loadError}
              actionText={language === "ta" ? "மீண்டும் முயற்சிக்கவும்" : "Retry"}
              onAction={() => loadSchemes(false)}
            />
          ) : filteredSchemes.length === 0 ? (
            <EmptyState
              title={language === "ta" ? "திட்டங்கள் எதுவும் காணப்படவில்லை" : "No Schemes Found"}
              description={
                language === "ta"
                  ? "வேறு சொற்களைப் பயன்படுத்தி தேடவும் அல்லது AI வழிகாட்டியிடம் கேட்கவும்."
                  : "Try different keywords or consult our Makkal AI Assistant."
              }
              actionText={language === "ta" ? "AI வழிகாட்டியிடம் கேட்க" : "Ask MAKKAL AI"}
              onAction={() => router.push("/assistant")}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {filteredSchemes.map((scheme) => (
                <SchemeCard key={scheme.id} scheme={scheme} language={language} className="w-full" />
              ))}
            </div>
          )}

          {/* Welfare Scheme Application Support Strip */}
          <div className="mt-10 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0066CC]" />
                <span>
                  {language === "ta"
                    ? "உங்கள் குடும்பத்திற்கு எந்த திட்டம் பொருந்தும் என சந்தேகமா?"
                    : "Unsure which Tamil Nadu scheme your household qualifies for?"}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {language === "ta"
                  ? "MAKKAL AI உதவியாளரிடம் தமிழ் அல்லது ஆங்கிலத்தில் கேளுங்கள் அல்லது அருகிலுள்ள CSC மையத்தில் உதவி பெறுங்கள்."
                  : "Ask our bilingual AI Assistant or reserve an assisted online desk slot at a verified nearby CSC center."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/assistant"
                className="px-4 py-2.5 rounded-xl bg-[#07152D] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
              >
                {language === "ta" ? "AI உதவியாளரிடம் கேட்க" : "Ask MAKKAL AI"}
              </Link>
              <Link
                href="/book"
                className="px-4 py-2.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] text-xs font-extrabold transition-colors"
              >
                {language === "ta" ? "CSC ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
