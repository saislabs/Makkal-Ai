"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import type { LiveHomePayload } from "@/lib/services/home-payload";
import {
  CORE_SERVICE_CATEGORIES,
  matchServicesForCoreCategory,
} from "@/lib/services/category-taxonomy";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import {
  ServiceActionModal,
  type ServiceModalTab,
} from "@/components/shared/ServiceActionModal";
import type { GovernmentService } from "@/types/service";
import {
  ArrowRight,
  Bot,
  Briefcase,
  Building2,
  CalendarCheck2,
  ChevronRight,
  Gift,
  GraduationCap,
  HeartPulse,
  Landmark,
  Lightbulb,
  MapPin,
  Megaphone,
  Search,
  Sparkles,
  Sprout,
  Users,
} from "lucide-react";

interface MobileTabletHomeViewProps {
  payload: LiveHomePayload;
}

const TILE_VISUALS: Record<
  string,
  {
    icon: React.ComponentType<{ className?: string }>;
    bg: string;
    color: string;
  }
> = {
  services: { icon: Landmark, bg: "bg-blue-50", color: "text-[#0066CC]" },
  education: { icon: GraduationCap, bg: "bg-emerald-50", color: "text-emerald-700" },
  employment: { icon: Briefcase, bg: "bg-amber-50", color: "text-amber-600" },
  healthcare: { icon: HeartPulse, bg: "bg-purple-50", color: "text-purple-600" },
  schemes: { icon: Gift, bg: "bg-orange-50", color: "text-orange-600" },
  agriculture: { icon: Sprout, bg: "bg-teal-50", color: "text-teal-700" },
  "women-senior": { icon: Users, bg: "bg-pink-50", color: "text-pink-600" },
  utility: { icon: Lightbulb, bg: "bg-sky-50", color: "text-sky-600" },
};

export const MobileTabletHomeView: React.FC<MobileTabletHomeViewProps> = ({
  payload,
}) => {
  const { language } = useLanguage();
  const isTa = language === "ta";
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [modalService, setModalService] = useState<GovernmentService | null>(null);
  const [modalTab, setModalTab] = useState<ServiceModalTab>("eligibility");

  const combinedItems = useMemo(() => {
    const slugs = new Set(payload.services.map((s) => s.slug));
    const convertedSchemes = payload.schemes
      .filter((sch) => !slugs.has(sch.slug))
      .map(schemeToGovernmentService);
    return [...payload.services, ...convertedSchemes];
  }, [payload.services, payload.schemes]);

  const featuredTiles = useMemo(() => {
    const preferredOrder = [
      "services",
      "education",
      "employment",
      "healthcare",
      "schemes",
      "agriculture",
      "women-senior",
      "utility",
    ];
    return preferredOrder
      .map((id) => CORE_SERVICE_CATEGORIES.find((c) => c.id === id))
      .filter(Boolean)
      .slice(0, 6)
      .map((cat) => {
        const matched = matchServicesForCoreCategory(cat!, combinedItems);
        const visual = TILE_VISUALS[cat!.id] || {
          icon: Landmark,
          bg: "bg-blue-50",
          color: "text-[#0066CC]",
        };
        return {
          cat: cat!,
          count: matched.length,
          visual,
          href: cat!.href,
        };
      });
  }, [combinedItems]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/services?q=${encodeURIComponent(q)}` : "/services");
  };

  return (
    <div className="lg:hidden bg-[#F4F8FD] pb-6">
      {/* 1. Curved Blue App Welcome Hero */}
      <section className="relative bg-gradient-to-br from-[#0B2D55] via-[#00529B] to-[#0077E6] text-white px-4 sm:px-6 pt-5 pb-7 rounded-b-[28px] shadow-md overflow-hidden">
        {/* Ambient radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-white/10 blur-2xl"
        />

        <div className="max-w-3xl mx-auto relative space-y-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <span className="text-[#FFB800]">வணக்கம்!</span>
              <span aria-hidden="true">👋</span>
            </h1>
            <p className="text-sm sm:text-base text-blue-100 font-medium">
              {isTa
                ? "இன்று உங்களுக்கு எந்த சேவையில் உதவலாம்?"
                : "How can we help you today?"}
            </p>
          </div>

          {/* App Pill Search Input */}
          <form onSubmit={handleSearch} className="relative">
            <div className="flex items-center h-12 sm:h-[52px] bg-white rounded-2xl shadow-lg px-3.5 gap-2.5 focus-within:ring-2 focus-within:ring-[#FFB800]">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isTa
                    ? "சேவைகள் & திட்டங்களைத் தேடுக..."
                    : "Search services and schemes..."
                }
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-[#0066CC] hover:bg-[#0B2D55] text-white text-xs font-extrabold shrink-0 transition-colors"
              >
                {isTa ? "தேடு" : "Search"}
              </button>
            </div>
          </form>

          {/* Compact Live Counters */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <Link
              href="/services"
              className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-white"
            >
              {payload.heroMetrics.servicesCount} {isTa ? "சேவைகள்" : "Services"}
            </Link>
            <Link
              href="/schemes"
              className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-amber-200"
            >
              {payload.heroMetrics.schemesCount} {isTa ? "நலத்திட்டங்கள்" : "Schemes"}
            </Link>
            <Link
              href="/csc-centres"
              className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-emerald-200"
            >
              {payload.heroMetrics.centersCount} {isTa ? "அங்கீகரிக்கப்பட்ட CSC" : "Approved CSCs"}
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-5 mt-5">
        {/* 2. Ask Makkal AI Prominent Card Banner */}
        <Link
          href="/assistant"
          className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#07152D] via-[#0B2D55] to-[#00529B] p-4 sm:p-5 text-white shadow-md active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 relative">
              <Bot className="w-6 h-6 text-[#FFB800]" />
              <Sparkles className="w-3.5 h-3.5 text-sky-300 absolute -top-1 -right-1" />
            </div>
            <div className="min-w-0">
              <div className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                {isTa ? "கேளுங்கள் மக்கள் AI" : "Ask Makkal AI"}
              </div>
              <div className="text-xs sm:text-sm text-blue-100/90 leading-snug">
                {isTa
                  ? "தமிழ் & ஆங்கிலத்தில் உடனடி வழிகாட்டுதல்"
                  : "Get instant help in Tamil or English"}
              </div>
            </div>
          </div>
          <span className="w-10 h-10 rounded-full bg-white text-[#07152D] flex items-center justify-center shrink-0 shadow-sm">
            <ArrowRight className="w-5 h-5" />
          </span>
        </Link>

        {/* 3. Our Services Grid (2-col mobile, 3-col tablet) */}
        <section aria-labelledby="mobile-services-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="mobile-services-heading"
              className="text-base sm:text-lg font-extrabold text-[#0B2D55]"
            >
              {isTa ? "நமது சேவைகள்" : "Our Services"}
            </h2>
            <Link
              href="/services"
              className="text-xs sm:text-sm font-extrabold text-[#0066CC] inline-flex items-center gap-1 hover:underline"
            >
              <span>{isTa ? "அனைத்தும்" : "View All"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {featuredTiles.map(({ cat, count, visual, href }) => {
              const IconComp = visual.icon;
              return (
                <Link
                  key={cat.id}
                  href={href}
                  className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs hover:border-[#0066CC] active:scale-[0.98] transition-colors flex flex-col items-center text-center gap-2"
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${visual.bg} flex items-center justify-center`}
                  >
                    <IconComp className={`w-5 h-5 ${visual.color}`} />
                  </div>
                  <div className="space-y-0.5 min-w-0 w-full">
                    <div className="text-xs sm:text-sm font-extrabold text-[#0B2D55] line-clamp-1">
                      {isTa ? cat.title_ta : cat.title_en}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium line-clamp-1">
                      {count > 0
                        ? isTa
                          ? `${count} வழிகாட்டிகள்`
                          : `${count} Guides & Info`
                        : isTa
                        ? "தகுதி & விவரங்கள்"
                        : "Eligibility & Info"}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Quick-Tap Live Services & Schemes Strip */}
        {combinedItems.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B2D55]">
                {isTa ? "விரைவு தகுதி & ஆவணச் சரிபார்ப்பு" : "Quick Eligibility & Documents"}
              </h2>
              <Link
                href="/schemes"
                className="text-xs font-extrabold text-[#0066CC] hover:underline"
              >
                {isTa ? "நலத்திட்டங்கள் →" : "Schemes →"}
              </Link>
            </div>
            <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1 snap-x">
              {combinedItems.slice(0, 8).map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => {
                    setModalService(item);
                    setModalTab("eligibility");
                  }}
                  className="snap-start min-w-[215px] max-w-[235px] shrink-0 text-left bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs hover:border-[#0066CC] active:scale-[0.98] transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF3FF] text-[#00529B] text-[10px] font-extrabold">
                      {isTa ? item.category_ta : item.category_en}
                    </span>
                    <div className="text-xs sm:text-sm font-extrabold text-[#0B2D55] line-clamp-2 leading-snug">
                      {isTa ? item.title_ta : item.title_en}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#0066CC]">
                    <span>{isTa ? "தகுதி & முன்பதிவு" : "Check & Book"}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 5. Find Nearby CSC Centre Banner */}
        <section className="rounded-2xl bg-gradient-to-r from-[#EAF3FF] to-[#F8FBFF] border border-blue-200/80 p-4 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white border border-blue-200 flex items-center justify-center shrink-0 shadow-2xs">
              <Building2 className="w-6 h-6 text-[#0066CC]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-[#0B2D55] truncate">
                {isTa ? "அருகிலுள்ள CSC மையம்" : "Find Nearby CSC Centre"}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
                <span className="truncate">
                  {payload.centers.length > 0
                    ? isTa
                      ? `${payload.centers.length} அங்கீகரிக்கப்பட்ட மையங்கள் தயார்`
                      : `${payload.centers.length} verified centres ready for slot booking`
                    : isTa
                    ? "புதிய CSC மையங்கள் இணைக்கப்படுகின்றன"
                    : "Verified CSC centres onboarding across 38 districts"}
                </span>
              </div>
            </div>
          </div>

          <Link
            href={payload.centers.length > 0 ? "/book" : "/csc-centres"}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0066CC] hover:bg-[#0B2D55] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow-xs transition-colors"
          >
            <CalendarCheck2 className="w-3.5 h-3.5 sm:hidden" />
            <span>{isTa ? "தொடர்க" : "Find Now"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        {/* 6. Latest Updates Strip */}
        <section aria-labelledby="mobile-updates-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="mobile-updates-heading"
              className="text-base sm:text-lg font-extrabold text-[#0B2D55]"
            >
              {isTa ? "சமீபத்திய அறிவிப்புகள்" : "Latest Updates"}
            </h2>
            <Link
              href="/daily-updates"
              className="text-xs sm:text-sm font-extrabold text-[#0066CC] inline-flex items-center gap-1 hover:underline"
            >
              <span>{isTa ? "அனைத்தும்" : "View All"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {payload.dailyUpdates.slice(0, 3).map((upd) => (
              <Link
                key={upd.id}
                href={upd.actionUrl || "/daily-updates"}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs hover:border-[#0066CC] active:scale-[0.99] transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
                    <Megaphone className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#0B2D55] line-clamp-2 leading-snug">
                      {isTa ? upd.title_ta : upd.title_en}
                    </div>
                    <div className="text-[10.5px] text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>{upd.district}</span>
                      {upd.deadlineDate && (
                        <>
                          <span aria-hidden="true">•</span>
                          <span className="font-semibold text-amber-700">{upd.deadlineDate}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Interactive Service Modal */}
      <ServiceActionModal
        service={modalService}
        isOpen={Boolean(modalService)}
        initialTab={modalTab}
        language={language}
        onClose={() => setModalService(null)}
      />
    </div>
  );
};
