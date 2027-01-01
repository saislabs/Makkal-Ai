"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import {
  Bot,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Gift,
  Headphones,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface HeroQuickChip {
  label_ta: string;
  label_en: string;
  href: string;
  kind: "service" | "scheme";
}

export interface HeroPlatformMetrics {
  servicesCount: number;
  schemesCount: number;
  centersCount: number;
  districtsCount: number;
  dailyUpdatesCount?: number;
}

interface HeroProps {
  initialQuickChips?: HeroQuickChip[];
  metrics?: HeroPlatformMetrics;
}

export const Hero: React.FC<HeroProps> = ({ initialQuickChips, metrics }) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [emptySearchHint, setEmptySearchHint] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setEmptySearchHint(true);
      inputRef.current?.focus();
      return;
    }
    setEmptySearchHint(false);
    router.push(`/services?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const quickActions = [
    {
      href: "/assistant",
      icon: Bot,
      iconBg: "bg-blue-100 text-[#0066CC]",
      title_en: "AI Assistant",
      title_ta: "AI உதவியாளர்",
      sub_en: "Ask Anything",
      sub_ta: "தமிழில் கேளுங்கள்",
    },
    {
      href: "/services?filter=eligibility",
      icon: CheckCircle2,
      iconBg: "bg-emerald-100 text-emerald-700",
      title_en: "Check Eligibility",
      title_ta: "தகுதி சரிபார்க்க",
      sub_en: "Find Your Benefits",
      sub_ta: "உங்கள் தகுதி அறிவோம்",
    },
    {
      href: "/track",
      icon: ClipboardList,
      iconBg: "bg-indigo-100 text-indigo-700",
      title_en: "Track Application",
      title_ta: "நிலையை கண்காணிக்க",
      sub_en: "Live Queue & Status",
      sub_ta: "நேரடி காத்திருப்பு நேரம்",
    },
    {
      href: "/book",
      icon: CalendarCheck2,
      iconBg: "bg-amber-100 text-amber-700",
      title_en: "Book a Service",
      title_ta: "CSC ஸ்லாட் முன்பதிவு",
      sub_en: "Online Slot Booking",
      sub_ta: "ஆன்லைன் ஸ்லாட்",
    },
    {
      href: "/help",
      icon: Headphones,
      iconBg: "bg-cyan-100 text-cyan-700",
      title_en: "Get Help",
      title_ta: "உதவி பெறுக",
      sub_en: "We're Here for You",
      sub_ta: "உதவி & வழிகாட்டல்",
    },
  ];

  const metricItems = [
    {
      href: "/#live-catalog",
      icon: Layers,
      iconColor: "text-[#00529B]",
      iconBg: "bg-[#EAF3FF]",
      value: metrics ? `${metrics.servicesCount}` : "0",
      label_en: "Verified Services",
      label_ta: "சரிபார்க்கப்பட்ட சேவைகள்",
      sub_en: "Certificates & Citizen Guides",
      sub_ta: "சான்றிதழ்கள் & வழிகாட்டிகள்",
    },
    {
      href: "/schemes",
      icon: Gift,
      iconColor: "text-amber-600",
      iconBg: "bg-amber-50",
      value: metrics ? `${metrics.schemesCount}` : "0",
      label_en: "Welfare Schemes",
      label_ta: "அரசு நலத்திட்டங்கள்",
      sub_en: "4-Step Guided Eligibility",
      sub_ta: "4-படி தகுதி & ஆவணச் சரிபார்ப்பு",
    },
    {
      href: "/csc-centres",
      icon: Building2,
      iconColor: "text-emerald-700",
      iconBg: "bg-emerald-50",
      value: metrics ? `${metrics.centersCount}` : "0",
      label_en: "Approved CSC Centres",
      label_ta: "அங்கீகரிக்கப்பட்ட CSC மையங்கள்",
      sub_en: metrics && metrics.centersCount > 0 ? `Across ${metrics.districtsCount} Districts` : "Awaiting Approved Centres",
      sub_ta: metrics && metrics.centersCount > 0 ? `${metrics.districtsCount} மாவட்டங்களில்` : "அங்கீகரிக்கப்பட்ட மையங்கள் விரைவில்",
    },
    {
      href: "/book",
      icon: ShieldCheck,
      iconColor: "text-indigo-700",
      iconBg: "bg-indigo-50",
      value: "5 Min",
      label_en: "Instant Slot Hold",
      label_ta: "உடனடி ஸ்லாட் முன்பதிவு",
      sub_en: "Free Booking & Live Tracking",
      sub_ta: "இலவச புக்கிங் & டிக்கெட் நிலை",
    },
  ];

  return (
    <section className="relative bg-white pb-6 sm:pb-8 border-b border-slate-200/80">
      {/* Clean UMANG-Style Luminous Civic Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#EDF5FF] via-[#F6FAFF] to-white text-[#0B2D55] pt-6 pb-8 sm:pt-9 sm:pb-11 border-b border-blue-100/80">
        <div
          className="absolute inset-0 opacity-35 bg-[radial-gradient(#93C5FD_1px,transparent_1px)] [background-size:22px_22px] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -top-24 -right-24 w-80 h-80 bg-[#008CFF]/10 rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col items-center space-y-4 sm:space-y-5 text-center min-w-0 animate-fade-up">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase bg-[#0B2D55] text-white shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB800] fill-[#FFB800] shrink-0" />
                <span>{t("tagline")}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white border border-blue-200 text-[#00529B]">
                <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{language === "ta" ? "தமிழ்நாடு முழுவதும் • 38 மாவட்டங்கள்" : "Tamil Nadu Citizen Super Platform"}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-black tracking-tight leading-[1.14] text-[#0B2D55]">
              {language === "ta" ? (
                <>
                  அரசு சேவைகள், தகுதி &amp;{" "}
                  <span className="text-[#00529B]">CSC ஸ்லாட் முன்பதிவு</span> ஒரே இடத்தில்
                </>
              ) : (
                <>
                  Access Govt Services, Schemes &amp;{" "}
                  <span className="text-[#00529B]">CSC Slots</span> in One Place
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              {language === "ta"
                ? "அரசு சான்றிதழ்கள், நலத்திட்டத் தகுதிப் பட்டியல், தேவையான ஆவணங்கள் மற்றும் அருகிலுள்ள CSC மையம் 5 நிமிட ஆன்லைன் ஸ்லாட் முன்பதிவு – எளிமையாக தமிழ் & ஆங்கிலத்தில்!"
                : "Verify scheme eligibility, check required documents, get step-by-step guidance, and book verified nearby CSC desks with live ticket tracking."}
            </p>

            {/* Smart Search Bar + Primary CTA */}
            <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto w-full pt-1">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white p-1.5 sm:p-2 rounded-2xl shadow-[0_8px_28px_rgba(7,21,45,0.09)] border border-blue-200/80 focus-within:ring-4 focus-within:ring-[#0066CC]/15">
                  <div className="flex items-center flex-1 px-3.5 py-2 min-w-0 min-h-[48px] sm:min-h-[52px]">
                    <Search className="w-5 h-5 text-[#0066CC] mr-3 shrink-0" />
                    <input
                      ref={inputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (emptySearchHint) setEmptySearchHint(false);
                      }}
                      placeholder={
                        language === "ta"
                          ? "சேவைகள், சான்றிதழ்கள் அல்லது திட்டங்களைத் தேடுங்கள்..."
                          : "Search Income Certificate, Welfare Schemes, or CSC centres..."
                      }
                      className="w-full min-w-0 text-[#172B4D] placeholder-slate-400 text-base outline-none bg-transparent"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="default"
                    className="rounded-xl px-7 min-h-[48px] sm:min-h-[52px] font-bold shrink-0"
                  >
                    {t("searchBtn")}
                  </Button>
                </div>
                {emptySearchHint && (
                  <p className="text-xs text-amber-700 mt-1.5 font-semibold text-left px-2">
                    {language === "ta"
                      ? "தேடுவதற்கு சேவையின் பெயரை உள்ளிடவும்."
                      : "Please enter a service or scheme name to search."}
                  </p>
                )}
              </form>

              {initialQuickChips && initialQuickChips.length > 0 && (
                <div className="flex items-center sm:flex-wrap justify-start sm:justify-center gap-1.5 pt-0.5 text-[11px] overflow-x-auto no-scrollbar pb-0.5 max-w-full">
                  <span className="text-slate-500 font-bold shrink-0">
                    {language === "ta" ? "பிரபலமானவை:" : "Popular:"}
                  </span>
                  {initialQuickChips.map((chip) => (
                    <Link
                      key={chip.href}
                      href={chip.href}
                      className="px-2.5 py-1 rounded-full bg-white hover:bg-[#00529B] hover:text-white active:scale-95 text-[#0B2D55] font-semibold border border-slate-200 hover:border-[#00529B] transition-all whitespace-nowrap shrink-0 shadow-2xs"
                    >
                      {language === "ta" ? chip.label_ta : chip.label_en}
                    </Link>
                  ))}
                </div>
              )}
          </div>
        </div>
      </div>

      {/* UMANG-Style Horizontal 4-Metric Trust Strip — Uniform Card Sizing */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5">
        <div className="rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200/90 overflow-hidden">
          {metricItems.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.label_en}
                href={m.href}
                className="bg-white hover:bg-[#F8FBFF] h-full min-h-[80px] px-4 py-3.5 flex items-center gap-3.5 min-w-0 transition-colors group"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${m.iconBg} group-hover:scale-105 transition-transform`}>
                  <Icon className={`w-5 h-5 ${m.iconColor}`} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-[15px] sm:text-base font-black text-[#0B2D55] leading-snug shrink-0 tabular-nums">
                      {m.value}
                    </span>
                    <span className="text-[13px] font-extrabold text-[#0B2D55] group-hover:text-[#00529B] leading-snug transition-colors">
                      {language === "ta" ? m.label_ta : m.label_en}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 leading-snug line-clamp-2">
                    {language === "ta" ? m.sub_ta : m.sub_en}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 5-Item Quick Action Bar — Matching Uniform Card Proportions */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-3.5">
        <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 p-2.5 grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {quickActions.map((item, idx) => {
            const Icon = item.icon;
            const isLast = idx === quickActions.length - 1;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`h-full min-h-[80px] flex items-center gap-3.5 px-3.5 py-3 rounded-xl bg-white hover:bg-[#EAF3FF]/70 active:scale-[0.98] transition-all group border border-slate-200/90 hover:border-blue-300 shadow-2xs ${
                  isLast ? "min-[380px]:col-span-2 sm:col-span-1" : ""
                }`}
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg} group-hover:scale-105 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-[13px] font-extrabold text-[#0B2D55] leading-snug group-hover:text-[#00529B]">
                    {language === "ta" ? item.title_ta : item.title_en}
                  </div>
                  <div className="text-xs text-slate-500 leading-snug line-clamp-2">
                    {language === "ta" ? item.sub_ta : item.sub_en}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};
