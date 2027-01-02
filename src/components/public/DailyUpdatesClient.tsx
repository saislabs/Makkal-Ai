"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import {
  DAILY_UPDATE_CATEGORY_META,
  DailyUpdateCategory,
  DailyUpdateRecord,
} from "@/types/daily-update";
import {
  ArrowRight,
  Bookmark,
  Calendar,
  MapPin,
  Megaphone,
  Search,
  Sparkles,
} from "lucide-react";

const TN_DISTRICTS = [
  "All Tamil Nadu",
  "Chennai",
  "Coimbatore",
  "Madurai",
  "Tiruchirappalli",
  "Salem",
  "Tirunelveli",
  "Vellore",
  "Tiruvannamalai",
  "Erode",
  "Thanjavur",
];

function DailyUpdatesInner({ initialUpdates }: { initialUpdates?: DailyUpdateRecord[] }) {
  const { language } = useLanguage();
  const isTa = language === "ta";
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") || "all") as DailyUpdateCategory | "all" | "saved";

  const hasInitial = Array.isArray(initialUpdates);
  const [updates, setUpdates] = useState<DailyUpdateRecord[]>(hasInitial ? initialUpdates : []);
  const [loading, setLoading] = useState(!hasInitial);
  const [activeTab, setActiveTab] = useState<DailyUpdateCategory | "all" | "saved">(initialTab);
  const [myDistrict, setMyDistrict] = useState("All Tamil Nadu");
  const [query, setQuery] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const d = localStorage.getItem("makkal_ai_my_district");
      if (d) setMyDistrict(d);
      const s = localStorage.getItem("makkal_ai_saved_updates");
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (hasInitial) return;
    setLoading(true);
    fetch("/api/public/daily-updates", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) {
          setUpdates(j.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [hasInitial]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem("makkal_ai_saved_updates", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return updates.filter((u) => {
      if (activeTab === "saved") {
        if (!savedIds.includes(u.id)) return false;
      } else if (activeTab !== "all" && u.category !== activeTab) {
        return false;
      }
      if (myDistrict !== "All Tamil Nadu") {
        const distLower = u.district.toLowerCase();
        if (distLower !== "all tamil nadu" && !distLower.includes(myDistrict.toLowerCase())) {
          return false;
        }
      }
      if (!q) return true;
      return (
        u.title_en.toLowerCase().includes(q) ||
        u.title_ta.toLowerCase().includes(q) ||
        u.summary_en.toLowerCase().includes(q) ||
        u.summary_ta.toLowerCase().includes(q)
      );
    });
  }, [updates, activeTab, myDistrict, query, savedIds]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0066CC] text-white py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Megaphone className="w-3.5 h-3.5" />
              <span>{isTa ? "தினசரி குடிமக்கள் அறிவிப்புகள்" : "My Day • Daily Citizen Updates"}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold">
              {isTa
                ? "இன்றைய அரசு அறிவிப்புகள், வேலை வாய்ப்புகள் & எச்சரிக்கைகள்"
                : "Daily Govt Updates, Opportunities, Scam Alerts & Deadlines"}
            </h1>
            <p className="text-sm text-blue-100/90">
              {isTa
                ? "உங்கள் மாவட்டத்திற்கான சரிபார்க்கப்பட்ட அறிவிப்புகள் மற்றும் கடைசி தேதி நினைவூட்டல்களை தினமும் தெரிந்து கொள்ளுங்கள்."
                : "Admin-verified daily announcements tailored to your Tamil Nadu district — bookmarked locally for quick return."}
            </p>
          </div>
          <Link
            href="/book"
            className="px-5 py-3 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] text-xs font-extrabold inline-flex items-center gap-2 shrink-0 self-start"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isTa ? "CSC ஆன்லைன் ஸ்லாட் முன்பதிவு" : "Book Online CSC Slot"}</span>
          </Link>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Controls */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isTa ? "அறிவிப்புகள், தேர்வுகள், திட்டங்களைத் தேடுக..." : "Search updates, exams, deadlines..."}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
                />
              </div>
              <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-xs">
                <MapPin className="w-4 h-4 text-[#0066CC]" />
                <select
                  value={myDistrict}
                  onChange={(e) => {
                    setMyDistrict(e.target.value);
                    try {
                      localStorage.setItem("makkal_ai_my_district", e.target.value);
                    } catch {}
                  }}
                  className="bg-transparent font-bold text-slate-900 outline-none"
                >
                  {TN_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label_en: "All Updates", label_ta: "அனைத்தும்" },
                { id: "daily_update", label_en: "Daily Updates", label_ta: "தினசரி அறிவிப்பு" },
                { id: "opportunity_radar", label_en: "Opportunity Radar", label_ta: "வேலை & கல்வி" },
                { id: "scam_alert", label_en: "Scam Alerts", label_ta: "போலி எச்சரிக்கை" },
                { id: "smart_reminder", label_en: "Smart Deadlines", label_ta: "கடைசி தேதி" },
                { id: "my_district", label_en: "My District", label_ta: "மாவட்ட செய்திகள்" },
                { id: "saved", label_en: `Saved (${savedIds.length})`, label_ta: `சேமித்தவை (${savedIds.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as DailyUpdateCategory | "all" | "saved")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeTab === t.id
                      ? "bg-[#07152D] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {isTa ? t.label_ta : t.label_en}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-44 rounded-2xl bg-white border border-slate-200 p-5 space-y-3 animate-pulse">
                  <div className="h-4 w-24 bg-slate-200 rounded-full" />
                  <div className="h-5 w-4/5 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
              {isTa
                ? "இந்த பிரிவில் தற்போது அறிவிப்புகள் இல்லை."
                : "No updates match the current filter."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const meta = DAILY_UPDATE_CATEGORY_META[item.category];
                const isSaved = savedIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${meta.badgeColor}`}
                        >
                          {isTa ? meta.label_ta : meta.label_en}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSave(item.id)}
                          aria-label={isSaved ? "Remove bookmark" : "Bookmark update"}
                          className={`p-1.5 rounded-lg border ${
                            isSaved
                              ? "bg-amber-100 border-amber-300 text-amber-700"
                              : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900"
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-amber-500" : ""}`} />
                        </button>
                      </div>
                      <h2 className="font-extrabold text-sm text-slate-900 leading-snug">
                        {isTa ? item.title_ta : item.title_en}
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {isTa ? item.summary_ta : item.summary_en}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 text-slate-500 font-semibold">
                        <span>📍 {item.district}</span>
                        {item.deadlineDate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-bold">
                            <Calendar className="w-3 h-3" />
                            {item.deadlineDate}
                          </span>
                        )}
                      </div>
                      {item.actionUrl && (
                        <Link
                          href={item.actionUrl}
                          className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
                        >
                          <span>
                            {isTa
                              ? item.actionLabel_ta || "விவரம் பார்க்க"
                              : item.actionLabel_en || "Explore"}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export function DailyUpdatesClient({ initialUpdates }: { initialUpdates?: DailyUpdateRecord[] }) {
  return (
    <Suspense fallback={null}>
      <DailyUpdatesInner initialUpdates={initialUpdates} />
    </Suspense>
  );
}
