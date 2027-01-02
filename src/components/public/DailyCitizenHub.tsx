"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { Modal } from "@/components/ui/Modal";
import {
  DAILY_UPDATE_CATEGORY_META,
  DailyUpdateRecord,
} from "@/types/daily-update";
import type { GovernmentScheme, GovernmentService } from "@/types/service";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Gift,
  MapPin,
  Megaphone,
  Search,
  ShieldAlert,
  Sparkles,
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

type HubTabId =
  | "all"
  | "daily_update"
  | "assistant"
  | "opportunity_radar"
  | "benefits"
  | "before_apply"
  | "my_district"
  | "scam_alert"
  | "smart_reminder";

interface DailyCitizenHubProps {
  initialUpdates?: DailyUpdateRecord[];
  initialServices?: GovernmentService[];
  initialSchemes?: GovernmentScheme[];
}

export const DailyCitizenHub: React.FC<DailyCitizenHubProps> = ({
  initialUpdates,
  initialServices = [],
  initialSchemes = [],
}) => {
  const { language } = useLanguage();
  const isTa = language === "ta";
  const router = useRouter();

  const [updates, setUpdates] = useState<DailyUpdateRecord[]>(initialUpdates || []);
  const [servicesList, setServicesList] = useState<GovernmentService[]>(initialServices);
  const [schemesList, setSchemesList] = useState<GovernmentScheme[]>(initialSchemes);
  const [myDistrict, setMyDistrict] = useState<string>("All Tamil Nadu");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<HubTabId>("all");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [previewUpdate, setPreviewUpdate] = useState<DailyUpdateRecord | null>(null);
  const [aiQuickInput, setAiQuickInput] = useState("");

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
    if (Array.isArray(initialUpdates)) {
      setUpdates(initialUpdates);
    } else {
      fetch("/api/public/daily-updates", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          if (j?.success && Array.isArray(j.data)) setUpdates(j.data);
        })
        .catch(() => {});
    }
  }, [initialUpdates]);

  useEffect(() => {
    if (initialServices.length > 0) {
      setServicesList(initialServices);
    } else {
      fetch("/api/public/services", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          if (j?.success && Array.isArray(j.data)) setServicesList(j.data);
        })
        .catch(() => {});
    }
    if (initialSchemes.length > 0) {
      setSchemesList(initialSchemes);
    } else {
      fetch("/api/public/schemes", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          if (j?.success && Array.isArray(j.data)) setSchemesList(j.data);
        })
        .catch(() => {});
    }
  }, [initialServices, initialSchemes]);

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

  const districtUpdates = useMemo(() => {
    return updates.filter((u) => {
      if (myDistrict === "All Tamil Nadu") return true;
      return (
        u.district.toLowerCase() === "all tamil nadu" ||
        u.district.toLowerCase().includes(myDistrict.toLowerCase())
      );
    });
  }, [updates, myDistrict]);

  const visibleUpdates = useMemo(() => {
    if (activeTab === "all") return districtUpdates.slice(0, 6);
    if (
      activeTab === "daily_update" ||
      activeTab === "opportunity_radar" ||
      activeTab === "scam_alert" ||
      activeTab === "smart_reminder"
    ) {
      return districtUpdates.filter((u) => u.category === activeTab);
    }
    if (activeTab === "my_district") {
      if (myDistrict === "All Tamil Nadu") {
        return updates.filter((u) => u.category === "my_district").length > 0
          ? updates.filter((u) => u.category === "my_district")
          : updates;
      }
      const exactDist = updates.filter((u) =>
        u.district.toLowerCase().includes(myDistrict.toLowerCase())
      );
      return exactDist.length > 0 ? exactDist : districtUpdates;
    }
    return districtUpdates.slice(0, 6);
  }, [activeTab, districtUpdates, myDistrict, updates]);

  const scamAlert = useMemo(
    () => updates.find((u) => u.category === "scam_alert"),
    [updates]
  );

  const categoryCount = (cat: string) =>
    districtUpdates.filter((u) => u.category === cat).length;

  const companionTiles: Array<{
    id: HubTabId;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    bg: string;
    activeRing: string;
    iconColor: string;
    badgeText: string;
    title_en: string;
    title_ta: string;
    sub_en: string;
    sub_ta: string;
  }> = [
    {
      id: "daily_update",
      href: "/daily-updates?tab=daily_update",
      icon: Megaphone,
      bg: "bg-sky-50 border-sky-200 hover:border-sky-400",
      activeRing: "ring-2 ring-[#0066CC] border-[#0066CC] bg-sky-100/70",
      iconColor: "text-[#0066CC]",
      badgeText: `${categoryCount("daily_update")}`,
      title_en: "Daily Updates",
      title_ta: "தினசரி அறிவிப்புகள்",
      sub_en: "Latest Govt. News & Announcements",
      sub_ta: "இன்றைய அரசு செய்திகள் & அறிவிப்புகள்",
    },
    {
      id: "assistant",
      href: "/assistant",
      icon: Bot,
      bg: "bg-amber-50 border-amber-200 hover:border-amber-400",
      activeRing: "ring-2 ring-amber-500 border-amber-500 bg-amber-100/60",
      iconColor: "text-amber-700",
      badgeText: "AI",
      title_en: "Ask MAKKAL AI",
      title_ta: "MAKKAL AI-யிடம் கேளுங்கள்",
      sub_en: "Get Instant Answers in Tamil",
      sub_ta: "தமிழில் உடனடி சந்தேக விளக்கம்",
    },
    {
      id: "opportunity_radar",
      href: "/daily-updates?tab=opportunity_radar",
      icon: Briefcase,
      bg: "bg-indigo-50 border-indigo-200 hover:border-indigo-400",
      activeRing: "ring-2 ring-indigo-600 border-indigo-600 bg-indigo-100/60",
      iconColor: "text-indigo-700",
      badgeText: `${categoryCount("opportunity_radar")}`,
      title_en: "Opportunity Radar",
      title_ta: "வாய்ப்புகள் & தேர்வுகள்",
      sub_en: "Jobs, Scholarships & Exams",
      sub_ta: "வேலைவாய்ப்பு & கல்வி உதவித்தொகை",
    },
    {
      id: "benefits",
      href: "/schemes",
      icon: Gift,
      bg: "bg-purple-50 border-purple-200 hover:border-purple-400",
      activeRing: "ring-2 ring-purple-600 border-purple-600 bg-purple-100/60",
      iconColor: "text-purple-700",
      badgeText: `${schemesList.length}`,
      title_en: "My Benefits",
      title_ta: "எனக்கான நலத்திட்டங்கள்",
      sub_en: "Know Your Government Schemes",
      sub_ta: "உங்கள் தகுதியான அரசு திட்டங்கள்",
    },
    {
      id: "before_apply",
      href: "/documents",
      icon: ClipboardCheck,
      bg: "bg-blue-50 border-blue-200 hover:border-blue-400",
      activeRing: "ring-2 ring-blue-600 border-blue-600 bg-blue-100/60",
      iconColor: "text-blue-700",
      badgeText: `${servicesList.length}`,
      title_en: "Before You Apply",
      title_ta: "விண்ணப்பிக்கும் முன்",
      sub_en: "Check Documents & Process",
      sub_ta: "தேவையான ஆவணங்கள் & வழிமுறைகள்",
    },
    {
      id: "my_district",
      href: "/daily-updates?tab=my_district",
      icon: MapPin,
      bg: "bg-rose-50 border-rose-200 hover:border-rose-400",
      activeRing: "ring-2 ring-rose-600 border-rose-600 bg-rose-100/60",
      iconColor: "text-rose-600",
      badgeText: myDistrict === "All Tamil Nadu" ? "38" : "1",
      title_en: "My District",
      title_ta: "எனது மாவட்டம்",
      sub_en: "Your District Information",
      sub_ta: "உள்ளூர் மாவட்ட செய்திகள் & CSC",
    },
    {
      id: "scam_alert",
      href: "/daily-updates?tab=scam_alert",
      icon: ShieldAlert,
      bg: "bg-emerald-50 border-emerald-200 hover:border-emerald-400",
      activeRing: "ring-2 ring-emerald-600 border-emerald-600 bg-emerald-100/60",
      iconColor: "text-emerald-700",
      badgeText: `${categoryCount("scam_alert")}`,
      title_en: "Scam Alert",
      title_ta: "போலி லிங்க் எச்சரிக்கை",
      sub_en: "Stay Safe from Fake Links",
      sub_ta: "போலி இணையதளங்களிலிருந்து பாதுகாப்பு",
    },
    {
      id: "smart_reminder",
      href: "/daily-updates?tab=smart_reminder",
      icon: Bell,
      bg: "bg-yellow-50 border-amber-300 hover:border-amber-500",
      activeRing: "ring-2 ring-amber-600 border-amber-600 bg-amber-100/70",
      iconColor: "text-amber-700",
      badgeText: `${categoryCount("smart_reminder")}`,
      title_en: "Smart Reminders",
      title_ta: "கடைசி தேதி நினைவூட்டல்",
      sub_en: "Never Miss Important Deadlines",
      sub_ta: "முக்கிய விண்ணப்ப கடைசி தேதிகள்",
    },
  ];

  const activeTileMeta = companionTiles.find((t) => t.id === activeTab);

  const handleTileClick = (tileId: HubTabId) => {
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 1024;
    if (isMobileViewport) {
      setActiveTab(tileId);
      setPreviewUpdate(null);
      setMobileSheetOpen(true);
      return;
    }
    setActiveTab((prev) => (prev === tileId ? "all" : tileId));
    document
      .getElementById("my-day-spotlight-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const renderExplorerBody = (onNavigate?: () => void) => {
    if (activeTab === "assistant") {
      return (
        <div className="rounded-2xl bg-white text-slate-900 p-4 sm:p-5 space-y-4 border border-slate-200/80">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = aiQuickInput.trim();
              onNavigate?.();
              router.push(q ? `/assistant?q=${encodeURIComponent(q)}` : "/assistant");
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#0066CC] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={aiQuickInput}
                onChange={(e) => setAiQuickInput(e.target.value)}
                placeholder={
                  isTa
                    ? "எ.கா. வருமானச் சான்றிதழ் பெற என்ன ஆவணங்கள் தேவை?"
                    : "e.g. What documents are needed for Income Certificate?"
                }
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
              />
            </div>
            <button
              type="submit"
              className="min-h-[48px] px-6 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#FFB800]" />
              <span>{isTa ? "AI-யிடம் கேள்" : "Ask AI Now"}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              {
                ta: "வருமானச் சான்றிதழ் தகுதி & ஆவணங்கள் என்ன?",
                en: "Income Certificate eligibility & documents?",
              },
              {
                ta: "கலைஞர் மகளிர் உரிமைத் திட்டம் யார் விண்ணப்பிக்கலாம்?",
                en: "Who can apply for Kalaignar Magalir Urimai scheme?",
              },
              {
                ta: "பட்டா / சிட்டா பெயர் மாற்றம் எப்படி செய்வது?",
                en: "How to apply for Patta / Chitta name transfer?",
              },
              {
                ta: "அருகிலுள்ள CSC மையம் ஸ்லாட் எப்படி book செய்வது?",
                en: "How do I book a nearby CSC centre slot?",
              },
            ].map((q) => (
              <Link
                key={q.en}
                href={`/assistant?q=${encodeURIComponent(isTa ? q.ta : q.en)}`}
                onClick={() => onNavigate?.()}
                className="p-3.5 rounded-xl bg-[#F4F8FD] hover:bg-[#EAF3FF] border border-slate-200 hover:border-[#0066CC] font-bold text-[#07152D] flex items-center justify-between gap-2 transition-colors"
              >
                <span>{isTa ? q.ta : q.en}</span>
                <ArrowRight className="w-4 h-4 text-[#0066CC] shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      );
    }

    if (activeTab === "benefits") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {schemesList.slice(0, 6).map((sch) => (
            <div
              key={sch.id || sch.slug}
              className="rounded-2xl bg-white text-slate-900 p-4 flex flex-col justify-between gap-3 border border-slate-200/80 shadow-sm"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                  <Gift className="w-3 h-3" />
                  <span>{isTa ? sch.department_ta : sch.department_en}</span>
                </span>
                <h4 className="font-extrabold text-sm text-[#07152D] leading-snug">
                  {isTa ? sch.title_ta : sch.title_en}
                </h4>
                <p className="text-xs font-bold text-emerald-700">
                  {isTa ? sch.benefit_ta : sch.benefit_en}
                </p>
              </div>
              <Link
                href={`/schemes/${sch.slug}#scheme-workflow`}
                onClick={() => onNavigate?.()}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-[#FFB800]" />
                <span>{isTa ? "தகுதி & Book CSC →" : "Check Eligibility & Book →"}</span>
              </Link>
            </div>
          ))}
        </div>
      );
    }

    if (activeTab === "before_apply") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {servicesList.slice(0, 6).map((svc) => (
            <div
              key={svc.id || svc.slug}
              className="rounded-2xl bg-white text-slate-900 p-4 flex flex-col justify-between gap-3 border border-slate-200/80 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0066CC] border border-blue-200">
                    {svc.required_documents?.length || 0} {isTa ? "ஆவணங்கள்" : "Docs"}
                  </span>
                  <span className="text-emerald-700 font-extrabold">
                    {isTa ? svc.fee_ta : svc.fee_en}
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-[#07152D] leading-snug">
                  {isTa ? svc.title_ta : svc.title_en}
                </h4>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  {svc.required_documents
                    ?.slice(0, 3)
                    .map((d) => (isTa ? d.name_ta : d.name_en))
                    .join(" • ")}
                </p>
              </div>
              <Link
                href={`/services/${svc.slug}#service-workflow`}
                onClick={() => onNavigate?.()}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileCheck2 className="w-4 h-4 text-[#FFB800]" />
                <span>{isTa ? "ஆவணங்கள் & Book CSC →" : "Docs & Book CSC →"}</span>
              </Link>
            </div>
          ))}
        </div>
      );
    }

    if (visibleUpdates.length === 0) {
      return (
        <div className="rounded-2xl bg-slate-900/5 lg:bg-white/10 border border-slate-200 lg:border-white/15 p-6 text-center space-y-3">
          <p className="text-sm font-bold text-slate-700 lg:text-blue-100">
            {updates.length === 0
              ? isTa
                ? "தற்போது வெளியிடப்பட்ட தினசரி அறிவிப்புகள் எதுவும் இல்லை."
                : "No official daily updates published yet."
              : isTa
              ? `தேர்ந்தெடுத்த பிரிவில் (${myDistrict}) தற்போதைக்கு அறிவிப்புகள் இல்லை.`
              : `No live announcements matched this filter in ${myDistrict}.`}
          </p>
          {updates.length > 0 && activeTab !== "all" && (
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FFB800] text-[#07152D] text-xs font-extrabold"
            >
              {isTa ? "எல்லா அறிவிப்புகளையும் பார்க்க" : "View All Active Updates"}
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleUpdates.map((item) => {
          const meta = DAILY_UPDATE_CATEGORY_META[item.category];
          const deadlinePill = getDaysRemainingLabel(item.deadlineDate, isTa);
          const isSaved = savedIds.includes(item.id);

          return (
            <div
              key={item.id}
              className="rounded-2xl bg-white text-slate-900 p-4 flex flex-col justify-between gap-3 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow"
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
                      aria-label="Save update"
                      className={`p-1.5 rounded-lg border ${
                        isSaved
                          ? "bg-amber-100 border-amber-300 text-amber-700"
                          : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-amber-500" : ""}`} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewUpdate(item)}
                  className="text-left group block w-full"
                >
                  <h4 className="font-extrabold text-sm text-[#07152D] group-hover:text-[#0066CC] leading-snug transition-colors">
                    {isTa ? item.title_ta : item.title_en}
                  </h4>
                </button>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {isTa ? item.summary_ta : item.summary_en}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-semibold">📍 {item.district}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewUpdate(item)}
                    className="font-extrabold text-[#07152D] hover:text-[#0066CC] hover:underline"
                  >
                    {isTa ? "முழு விவரம்" : "Read Details"}
                  </button>
                  {item.actionUrl && (
                    <Link
                      href={item.actionUrl}
                      onClick={() => onNavigate?.()}
                      className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
                    >
                      <span>
                        {isTa
                          ? item.actionLabel_ta || "தொடங்க"
                          : item.actionLabel_en || "Open"}
                      </span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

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

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
            <div className="flex items-center gap-2 bg-white px-3.5 min-h-[44px] rounded-xl border border-slate-300 text-sm">
              <MapPin className="w-4 h-4 text-[#0066CC] shrink-0" />
              <span className="font-bold text-slate-600 shrink-0">
                {isTa ? "மாவட்டம்:" : "District:"}
              </span>
              <select
                value={myDistrict}
                onChange={(e) => handleDistrictChange(e.target.value)}
                aria-label="Select My District"
                className="flex-1 bg-transparent font-extrabold text-[#07152D] outline-none text-sm"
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
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0066CC] hover:bg-[#004D99] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
            >
              <span>{isTa ? "அனைத்து தினசரி செய்திகள்" : "All Daily Updates"}</span>
              <ArrowRight className="w-4 h-4" />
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
            <button
              type="button"
              onClick={() => setPreviewUpdate(scamAlert)}
              className="text-rose-700 font-extrabold hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
            >
              {isTa ? "பாதுகாப்பு விவரம் →" : "Safety Details →"}
            </button>
          </div>
        )}

        {/* 8 Interactive Click-to-View Daily Companion Tiles */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {companionTiles.map((tile) => {
            const Icon = tile.icon;
            const isSelected = activeTab === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleTileClick(tile.id)}
                className={`relative p-4 rounded-2xl border card-hover-shadow active:scale-[0.98] shadow-sm flex flex-col items-center text-center gap-1.5 sm:gap-2 transition-all ${
                  isSelected ? `${tile.activeRing} shadow-md` : tile.bg
                }`}
              >
                <span
                  className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isSelected
                      ? "bg-[#07152D] text-[#FFB800]"
                      : "bg-white/90 border border-slate-200 text-slate-700"
                  }`}
                >
                  {tile.badgeText}
                </span>
                <div className="w-11 h-11 rounded-2xl bg-white shadow-sm border border-white flex items-center justify-center">
                  <Icon className={`w-6 h-6 ${tile.iconColor}`} />
                </div>
                <div className="font-extrabold text-sm text-slate-900">
                  {isTa ? tile.title_ta : tile.title_en}
                </div>
                <div className="text-[11px] text-slate-600 leading-snug">
                  {isTa ? tile.sub_ta : tile.sub_en}
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Click-to-Browse "My Day" Panel */}
        <div
          id="my-day-spotlight-panel"
          className="rounded-3xl bg-gradient-to-br from-[#07152D] via-[#0E2449] to-[#0052B4] text-white p-5 sm:p-6 space-y-4 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FFB800] text-[#050505] flex items-center justify-center font-black shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold">
                  {activeTileMeta
                    ? isTa
                      ? `${activeTileMeta.title_ta} — நேரடி விவரங்கள்`
                      : `${activeTileMeta.title_en} — Live Explorer`
                    : isTa
                    ? `My Day — உங்களுக்கான ${visibleUpdates.length} முக்கிய தினசரி அறிவிப்புகள்`
                    : `My Day — ${visibleUpdates.length} Important Updates for You Today`}
                </h3>
                <p className="text-[11px] text-blue-200">
                  {isTa
                    ? "மேலே உள்ள எந்த கார்டையும் கிளிக் செய்து இங்கேயே உடனே பார்க்கலாம்"
                    : "Click any card above to view live updates, benefits, checklists, or ask AI right here"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTab !== "all" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("all")}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white text-[#07152D] text-xs font-extrabold hover:bg-amber-300 transition-colors"
                >
                  {isTa ? "அனைத்தும் காட்டு" : "Show All Updates"}
                </button>
              )}
              <Link
                href={activeTileMeta?.href || "/daily-updates"}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold border border-white/20 inline-flex items-center gap-1 transition-colors"
              >
                <span>{isTa ? "முழுப் பக்கம் திறக்க →" : "Open Full View →"}</span>
              </Link>
            </div>
          </div>

          {renderExplorerBody()}
        </div>
      </div>

      {/* Mobile Instant Sheet Explorer (zero up/down scrolling on phones/tablets) */}
      <Modal
        isOpen={mobileSheetOpen}
        onClose={() => {
          setMobileSheetOpen(false);
          setPreviewUpdate(null);
        }}
        maxWidth="2xl"
        badge={
          previewUpdate
            ? isTa
              ? DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_ta
              : DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_en
            : "MY DAY COMPANION"
        }
        title={
          previewUpdate
            ? isTa
              ? previewUpdate.title_ta
              : previewUpdate.title_en
            : activeTileMeta
            ? isTa
              ? activeTileMeta.title_ta
              : activeTileMeta.title_en
            : isTa
            ? "இன்றைய முக்கிய அறிவிப்புகள்"
            : "Today's Citizen Updates"
        }
        description={
          previewUpdate
            ? `📍 ${previewUpdate.district}`
            : activeTileMeta
            ? isTa
              ? activeTileMeta.sub_ta
              : activeTileMeta.sub_en
            : undefined
        }
        footer={
          <div className="flex items-center justify-between gap-3 w-full">
            <button
              type="button"
              onClick={() => {
                if (previewUpdate) {
                  setPreviewUpdate(null);
                } else {
                  setMobileSheetOpen(false);
                }
              }}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#172B4D] inline-flex items-center gap-1.5"
            >
              {previewUpdate && <ArrowLeft className="w-4 h-4" />}
              <span>
                {previewUpdate
                  ? isTa
                    ? "பட்டியலுக்குத் திரும்பு"
                    : "Back to List"
                  : isTa
                  ? "மூடு"
                  : "Close"}
              </span>
            </button>
            <Link
              href={previewUpdate?.actionUrl || activeTileMeta?.href || "/daily-updates"}
              onClick={() => {
                setMobileSheetOpen(false);
                setPreviewUpdate(null);
              }}
              className="flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>
                {previewUpdate?.actionUrl
                  ? isTa
                    ? previewUpdate.actionLabel_ta || "தொடங்க"
                    : previewUpdate.actionLabel_en || "Proceed"
                  : isTa
                  ? "முழுப் பக்கம் திறக்க"
                  : "Open Full View"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        }
      >
        <div className="space-y-4">
          {/* 1-Tap Horizontal Switcher Across All 8 Companion Modes (Zero Scrolling!) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => {
                setPreviewUpdate(null);
                setActiveTab("all");
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap shrink-0 transition-colors ${
                activeTab === "all" && !previewUpdate
                  ? "bg-[#07152D] text-white border-[#07152D]"
                  : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              {isTa ? "அனைத்தும்" : "All"}
            </button>
            {companionTiles.map((tile) => {
              const Icon = tile.icon;
              const isCurrent = activeTab === tile.id && !previewUpdate;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => {
                    setPreviewUpdate(null);
                    setActiveTab(tile.id);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                    isCurrent
                      ? "bg-[#0066CC] text-white border-[#0066CC]"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isCurrent ? "text-[#FFB800]" : tile.iconColor}`} />
                  <span>{isTa ? tile.title_ta : tile.title_en}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isCurrent ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tile.badgeText}
                  </span>
                </button>
              );
            })}
          </div>

          {previewUpdate ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`px-2.5 py-1 rounded-full font-extrabold border ${
                    DAILY_UPDATE_CATEGORY_META[previewUpdate.category].badgeColor
                  }`}
                >
                  {isTa
                    ? DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_ta
                    : DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_en}
                </span>
                {previewUpdate.deadlineDate && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold">
                    ⏳ {previewUpdate.deadlineDate}
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-[#172B4D] leading-relaxed">
                {isTa ? previewUpdate.summary_ta : previewUpdate.summary_en}
              </p>
              <button
                type="button"
                onClick={() => toggleSave(previewUpdate.id)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-[#172B4D] inline-flex items-center justify-center gap-2 hover:bg-slate-50"
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    savedIds.includes(previewUpdate.id) ? "fill-amber-500 text-amber-600" : ""
                  }`}
                />
                <span>
                  {savedIds.includes(previewUpdate.id)
                    ? isTa
                      ? "சேமிக்கப்பட்டது"
                      : "Saved"
                    : isTa
                    ? "பின்னர் பார்க்க சேமி"
                    : "Save Update"}
                </span>
              </button>
            </div>
          ) : (
            renderExplorerBody(() => setMobileSheetOpen(false))
          )}
        </div>
      </Modal>

      {/* Desktop Update Details Reader Modal (only when mobile sheet isn't already open) */}
      <Modal
        isOpen={Boolean(previewUpdate) && !mobileSheetOpen}
        onClose={() => setPreviewUpdate(null)}
        maxWidth="lg"
        badge={
          previewUpdate
            ? isTa
              ? DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_ta
              : DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_en
            : undefined
        }
        title={
          previewUpdate
            ? isTa
              ? previewUpdate.title_ta
              : previewUpdate.title_en
            : ""
        }
        description={
          previewUpdate ? `📍 ${previewUpdate.district}` : undefined
        }
      >
        {previewUpdate && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-extrabold border ${
                  DAILY_UPDATE_CATEGORY_META[previewUpdate.category].badgeColor
                }`}
              >
                {isTa
                  ? DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_ta
                  : DAILY_UPDATE_CATEGORY_META[previewUpdate.category].label_en}
              </span>
              {previewUpdate.deadlineDate && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold">
                  ⏳ {previewUpdate.deadlineDate}
                </span>
              )}
            </div>

            <p className="text-sm sm:text-base text-[#172B4D] leading-relaxed">
              {isTa ? previewUpdate.summary_ta : previewUpdate.summary_en}
            </p>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => toggleSave(previewUpdate.id)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-[#172B4D] inline-flex items-center justify-center gap-2 hover:bg-slate-50"
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    savedIds.includes(previewUpdate.id) ? "fill-amber-500 text-amber-600" : ""
                  }`}
                />
                <span>
                  {savedIds.includes(previewUpdate.id)
                    ? isTa
                      ? "சேமிக்கப்பட்டது"
                      : "Saved"
                    : isTa
                    ? "பின்னர் பார்க்க சேமி"
                    : "Save Update"}
                </span>
              </button>

              {previewUpdate.actionUrl && (
                <Link
                  href={previewUpdate.actionUrl}
                  onClick={() => setPreviewUpdate(null)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {isTa
                      ? previewUpdate.actionLabel_ta || "சேவை / முன்பதிவுக்குச் செல்"
                      : previewUpdate.actionLabel_en || "Proceed to Action"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
};
