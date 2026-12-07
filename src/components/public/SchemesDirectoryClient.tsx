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
import { BrandLoader } from "@/components/shared/BrandLoader";
import { Search } from "lucide-react";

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
    fetch("/api/public/schemes")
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
      return loadSchemes(false);
    }
    return undefined;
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
              <span aria-current="page">
                {language === "ta" ? "அரசு நலத்திட்டங்கள்" : "Government Schemes"}
              </span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight break-words">
              {language === "ta"
                ? "தமிழ்நாடு அரசின் முக்கிய மக்கள் நலத்திட்டங்கள்"
                : "Tamil Nadu Public Welfare Schemes Directory"}
            </h1>
            <p className="text-slate-600 mt-2 max-w-3xl text-sm sm:text-base">
              {language === "ta"
                ? "கலைஞர் மகளிர் உரிமைத் திட்டம் (KMUT), புதுமைப் பெண், தமிழ்ப் புதல்வன் உள்ளிட்ட அரசின் முக்கிய மக்கள் நலத்திட்டங்களின் தகுதிகள், பயன்கள் மற்றும் விண்ணப்பிக்கும் நெறிமுறைகள்."
                : "Official guidelines, target beneficiaries, monthly financial benefits, and eligibility rules for key Tamil Nadu welfare programs."}
            </p>
          </div>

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
                  className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </div>

              <div className="md:col-span-4 min-w-0">
                <select
                  aria-label={language === "ta" ? "துறை வடிகட்டி" : "Filter schemes by department"}
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-secondary font-medium"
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
            <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center">
              <BrandLoader
                size="md"
                label="MAKKAL AI"
                sublabel={
                  language === "ta"
                    ? "சரிபார்க்கப்பட்ட நலத்திட்டங்கள் ஏற்றப்படுகின்றன..."
                    : "Loading verified welfare schemes..."
                }
              />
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredSchemes.map((scheme) => (
                <SchemeCard key={scheme.id} scheme={scheme} language={language} />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
