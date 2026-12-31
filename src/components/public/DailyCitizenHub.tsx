"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  DAILY_UPDATE_CATEGORY_META,
  DailyUpdateRecord,
} from "@/types/daily-update";
import {
  ArrowRight,
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Calendar,
  ClipboardCheck,
  Gift,
  MapPin,
  Megaphone,
  ShieldAlert,
  Sun,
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

function getDaysRemainingLabel(deadlineDate: string | undefined, ta: boolean): string | null {
  if (!deadlineDate) return null;
  const target = new Date(`${deadlineDate}T23:59:59`).getTime();
  if (!Number.isFinite(target)) return null;
  const diffDays = Math.ceil((target - Date.now()) / 86_400_000);
  if (diffDays < 0) return ta ? "காலாவதியானது" : "Closed";
  if (diffDays === 0) return ta ? "இன்றே கடைசி நாள்!" : "Ends Today!";
  return ta ? `${diffDays} நாட்கள் உள்ளன` : `${diffDays} days left`;
}

interface DailyCitizenHubProps {
  initialUpdates?: DailyUpdateRecord[];
}

export const DailyCitizenHub: React.FC<DailyCitizenHubProps> = ({ initialUpdates }) => {
  const { language } = useLanguage();
  const isTa = language === "ta";

  const [updates, setUpdates] = useState<DailyUpdateRecord[]>(initialUpdates || []);
  const [myDistrict, setMyDistrict] = useState<string>("All Tamil Nadu");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const savedDist = localStorage.getItem("makkal_ai_my_district");
      if (savedDist) setMyDistrict(savedDist);
      const savedRaw = localStorage.getItem("makkal_ai_saved_updates");
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  useEffect(() => {
    if (initialUpdates && initialUpdates.length > 0) return;
    fetch("/api/public/daily-updates", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) setUpdates(j.data);
      })
      .catch(() => {});
  }, [initialUpdates]);

  const handleDistrictChange = (dist: string) => {
    setMyDistrict(dist);
    try {
      localStorage.setItem("makkal_ai_my_district", dist);
    } catch {}
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem("makkal_ai_saved_updates", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const visibleMyDay = useMemo(() => {
    return updates
      .filter((u) => {
        if (myDistrict === "All Tamil Nadu") return true;
        return (
          u.district.toLowerCase() === "all tamil nadu" ||
          u.district.toLowerCase().includes(myDistrict.toLowerCase())
        );
      })
      .slice(0, 5);
  }, [updates, myDistrict]);

  const scamAlert = useMemo(
    () => updates.find((u) => u.category === "scam_alert"),
    [updates]
  );

  const companionTiles = [
    {
      href: "/daily-updates?tab=daily_update",
      icon: Megaphone,
      bg: "bg-sky-50 border-sky-200 hover:border-sky-400",
      iconColor: "text-[#0066CC]",
      title_en: "Daily Updates",
      title_ta: "தினசரி அறிவிப்புகள்",
      sub_en: "Latest Govt. News & Announcements",
      sub_ta: "இன்றைய அரசு செய்திகள் & அறிவிப்புகள்",
    },
    {
      href: "/assistant",
      icon: Bot,
      bg: "bg-amber-50 border-amber-200 hover:border-amber-400",
      iconColor: "text-amber-700",
      title_en: "Ask MAKKAL AI",
      title_ta: "MAKKAL AI-யிடம் கேளுங்கள்",
      sub_en: "Get Instant Answers in Tamil",
      sub_ta: "தமிழில் உடனடி சந்தேக விளக்கம்",
    },
    {
      href: "/daily-updates?tab=opportunity_radar",
      icon: Briefcase,
      bg: "bg-indigo-50 border-indigo-200 hover:border-indigo-400",
      iconColor: "text-indigo-700",
      title_en: "Opportunity Radar",
      title_ta: "வாய்ப்புகள் & தேர்வுகள்",
      sub_en: "Jobs, Scholarships & Exams",
      sub_ta: "வேலைவாய்ப்பு & கல்வி உதவித்தொகை",
    },
    {
      href: "/schemes",
      icon: Gift,
      bg: "bg-purple-50 border-purple-200 hover:border-purple-400",
      iconColor: "text-purple-700",
      title_en: "My Benefits",
      title_ta: "எனக்கான நலத்திட்டங்கள்",
      sub_en: "Know Your Government Schemes",
      sub_ta: "உங்கள் தகுதியான அரசு திட்டங்கள்",
    },
    {
      href: "/documents",
      icon: ClipboardCheck,
      bg: "bg-blue-50 border-blue-200 hover:border-blue-400",
      iconColor: "text-blue-700",
      title_en: "Before You Apply",
      title_ta: "விண்ணப்பிக்கும் முன்",
      sub_en: "Check Documents & Process",
      sub_ta: "தேவையான ஆவணங்கள் & வழிமுறைகள்",
    },
    {
      href: "/daily-updates?tab=my_district",
      icon: MapPin,
      bg: "bg-rose-50 border-rose-200 hover:border-rose-400",
      iconColor: "text-rose-600",
      title_en: "My District",
      title_ta: "எனது மாவட்டம்",
      sub_en: "Your District Information",
      sub_ta: "உள்ளூர் மாவட்ட செய்திகள் & CSC",
    },
    {
      href: "/daily-updates?tab=scam_alert",
      icon: ShieldAlert,
      bg: "bg-emerald-50 border-emerald-200 hover:border-emerald-400",
      iconColor: "text-emerald-700",
      title_en: "Scam Alert",
      title_ta: "போலி லிங்க் எச்சரிக்கை",
      sub_en: "Stay Safe from Fake Links",
      sub_ta: "போலி இணையதளங்களிலிருந்து பாதுகாப்பு",
    },
    {
      href: "/daily-updates?tab=smart_reminder",
      icon: Bell,
      bg: "bg-yellow-50 border-amber-300 hover:border-amber-500",
      iconColor: "text-amber-700",
      title_en: "Smart Reminders",
      title_ta: "கடைசி தேதி நினைவூட்டல்",
      sub_en: "Never Miss Important Deadlines",
      sub_ta: "முக்கிய விண்ணப்ப கடைசி தேதிகள்",
    },
  ];

  return (
    <section className="py-12 sm:py-14 bg-[#F8FAFC] border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Tagline Bar matching Poster */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#07152D] text-[#FFB800] text-[11px] font-extrabold tracking-wide uppercase">
              <Sun className="w-3.5 h-3.5" />
              <span>
                {isTa
                  ? "ஒரே தளம் • ஒவ்வொரு குடிமகனுக்கும் • தினசரி தேவைகளுக்கு"
                  : "One Platform. Every Citizen. Everyday Needs."}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#07152D] mt-2 tracking-tight">
              {isTa
                ? "வணக்கம்! இன்றைய முக்கிய அரசு அறிவிப்புகள் (My Day)"
                : "Good Morning! Your Daily Citizen Companion (My Day)"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200 text-xs">
              <MapPin className="w-4 h-4 text-[#0066CC]" />
              <span className="font-bold text-slate-600">
                {isTa ? "மாவட்டம்:" : "My District:"}
              </span>
              <select
                value={myDistrict}
                onChange={(e) => handleDistrictChange(e.target.value)}
                aria-label="Select My District"
                className="bg-transparent font-extrabold text-[#07152D] outline-none"
              >
                {TN_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <Link
              href="/daily-updates"
              className="px-4 py-2 rounded-xl bg-[#0066CC] hover:bg-[#004D99] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <span>{isTa ? "அனைத்து தினசரி செய்திகள்" : "All Daily Updates"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Live Scam Alert Strip when Admin has a published scam alert */}
        {scamAlert && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2.5 text-rose-950">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-extrabold uppercase text-rose-700 mr-1.5">
                  [{isTa ? "போலி எச்சரிக்கை" : "SCAM ALERT"}]
                </span>
                <span className="font-bold">
                  {isTa ? scamAlert.title_ta : scamAlert.title_en}
                </span>
                <span className="text-rose-800 ml-1.5 hidden md:inline">
                  — {isTa ? scamAlert.summary_ta : scamAlert.summary_en}
                </span>
              </div>
            </div>
            <Link
              href="/daily-updates?tab=scam_alert"
              className="text-rose-700 font-extrabold hover:underline whitespace-nowrap shrink-0"
            >
              {isTa ? "பாதுகாப்பு விவரம் →" : "Safety Details →"}
            </Link>
          </div>
        )}

        {/* 8 Daily Companion Tiles from Poster */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {companionTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.title_en}
                href={tile.href}
                className={`p-4 rounded-2xl border transition-all shadow-sm hover:shadow-md flex flex-col items-center text-center gap-2 ${tile.bg}`}
              >
                <div className="w-11 h-11 rounded-2xl bg-white shadow-sm border border-white flex items-center justify-center">
                  <Icon className={`w-6 h-6 ${tile.iconColor}`} />
                </div>
                <div className="font-extrabold text-sm text-slate-900">
                  {isTa ? tile.title_ta : tile.title_en}
                </div>
                <div className="text-[11px] text-slate-600 leading-snug">
                  {isTa ? tile.sub_ta : tile.sub_en}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Admin-Curated "My Day" Live Updates Feed */}
        {visibleMyDay.length > 0 && (
          <div className="rounded-3xl bg-gradient-to-br from-[#07152D] via-[#0E2449] to-[#0052B4] text-white p-5 sm:p-6 space-y-4 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFB800] text-[#050505] flex items-center justify-center font-black">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold">
                    {isTa
                      ? `My Day — உங்களுக்கான ${visibleMyDay.length} முக்கிய தினசரி அறிவிப்புகள்`
                      : `My Day — ${visibleMyDay.length} Important Updates for You Today`}
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    {isTa
                      ? "Admin சரிபார்த்து தினமும் புதுப்பிக்கும் அதிகாரப்பூர்வ அறிவிப்புகள்"
                      : "Admin-verified daily updates, opportunity alerts & deadlines"}
                  </p>
                </div>
              </div>
              <Link
                href="/daily-updates"
                className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold border border-white/20 transition-colors"
              >
                {isTa ? "அனைத்தையும் பார்க்க →" : "Open Full Feed →"}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleMyDay.map((item) => {
                const meta = DAILY_UPDATE_CATEGORY_META[item.category];
                const deadlinePill = getDaysRemainingLabel(item.deadlineDate, isTa);
                const isSaved = savedIds.includes(item.id);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white text-slate-900 p-4 flex flex-col justify-between gap-3 shadow-md"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${meta.badgeColor}`}
                        >
                          {isTa ? meta.label_ta : meta.label_en}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {deadlinePill && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                              ⏳ {deadlinePill}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleSave(item.id)}
                            title={isSaved ? "Saved" : "Save for later"}
                            className={`p-1 rounded-lg border ${
                              isSaved
                                ? "bg-amber-100 border-amber-300 text-amber-700"
                                : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-amber-500" : ""}`} />
                          </button>
                        </div>
                      </div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 leading-snug">
                        {isTa ? item.title_ta : item.title_en}
                      </h4>
                      <p className="text-[11px] text-slate-600 line-clamp-2">
                        {isTa ? item.summary_ta : item.summary_en}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-500 font-semibold">📍 {item.district}</span>
                      {item.actionUrl && (
                        <Link
                          href={item.actionUrl}
                          className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
                        >
                          <span>
                            {isTa
                              ? item.actionLabel_ta || "பார்க்க"
                              : item.actionLabel_en || "Explore"}
                          </span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
