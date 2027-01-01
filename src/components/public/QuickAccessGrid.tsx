"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import {
  CORE_SERVICE_CATEGORIES,
  filterCustomAdminCategories,
  matchServicesForCoreCategory,
} from "@/lib/services/category-taxonomy";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import type { GovernmentScheme, GovernmentService, ServiceCategory } from "@/types/service";
import {
  Landmark,
  Briefcase,
  GraduationCap,
  Star,
  HeartPulse,
  Sprout,
  Building2,
  Lightbulb,
  MessageSquare,
  MapPin,
  Users,
  Laptop,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  FileText,
  Layers,
  CalendarCheck2,
} from "lucide-react";

interface QuickAccessGridProps {
  initialCategories?: ServiceCategory[];
  initialServices?: GovernmentService[];
  initialSchemes?: GovernmentScheme[];
}

const CATEGORY_VISUALS: Record<
  string,
  {
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
  }
> = {
  services: { icon: Landmark, iconBg: "bg-blue-50 border-blue-200", iconColor: "text-blue-700" },
  employment: { icon: Briefcase, iconBg: "bg-indigo-50 border-indigo-200", iconColor: "text-indigo-700" },
  education: { icon: GraduationCap, iconBg: "bg-purple-50 border-purple-200", iconColor: "text-purple-700" },
  schemes: { icon: Star, iconBg: "bg-amber-50 border-amber-200", iconColor: "text-amber-600" },
  healthcare: { icon: HeartPulse, iconBg: "bg-rose-50 border-rose-200", iconColor: "text-rose-600" },
  agriculture: { icon: Sprout, iconBg: "bg-emerald-50 border-emerald-200", iconColor: "text-emerald-700" },
  business: { icon: Building2, iconBg: "bg-cyan-50 border-cyan-200", iconColor: "text-cyan-700" },
  utility: { icon: Lightbulb, iconBg: "bg-yellow-50 border-yellow-200", iconColor: "text-yellow-600" },
  "women-senior": { icon: Users, iconBg: "bg-pink-50 border-pink-200", iconColor: "text-pink-600" },
  grievance: { icon: MessageSquare, iconBg: "bg-orange-50 border-orange-200", iconColor: "text-orange-600" },
  csc: { icon: MapPin, iconBg: "bg-teal-50 border-teal-200", iconColor: "text-teal-700" },
  "ai-learning": { icon: Laptop, iconBg: "bg-violet-50 border-violet-200", iconColor: "text-violet-700" },
};

export const QuickAccessGrid: React.FC<QuickAccessGridProps> = ({
  initialCategories = [],
  initialServices = [],
  initialSchemes = [],
}) => {
  const { language } = useLanguage();
  const isTa = language === "ta";

  const combinedItems = useMemo(() => {
    const seen = new Set(initialServices.map((s) => s.slug));
    const convertedSchemes = initialSchemes
      .filter((sch) => !seen.has(sch.slug))
      .map(schemeToGovernmentService);
    return [...initialServices, ...convertedSchemes];
  }, [initialServices, initialSchemes]);

  const { coreTilesWithLiveServices, customAdminCategories } = useMemo(() => {
    const extraCats = filterCustomAdminCategories(initialCategories, combinedItems);
    const enrichedCore = CORE_SERVICE_CATEGORIES.map((tile) => ({
      tile,
      liveServices: matchServicesForCoreCategory(tile, combinedItems, extraCats),
    }));

    const enrichedCustom = extraCats.map((cat, idx) => {
      const matched = combinedItems.filter(
        (svc) =>
          svc.category_id === cat.id ||
          svc.category_id === cat.slug ||
          (svc.category_en && svc.category_en.toLowerCase() === cat.name_en.toLowerCase())
      );
      return {
        category: cat,
        num: String(CORE_SERVICE_CATEGORIES.length + idx + 1).padStart(2, "0"),
        liveServices: matched,
      };
    });

    return { coreTilesWithLiveServices: enrichedCore, customAdminCategories: enrichedCustom };
  }, [initialCategories, combinedItems]);

  const totalCount = CORE_SERVICE_CATEGORIES.length + customAdminCategories.length;

  return (
    <section
      aria-labelledby="quick-access-heading"
      className="py-12 sm:py-14 bg-[#F5F8FC] border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* UMANG-Style Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-blue-200/80 text-[#00529B] text-[11px] font-bold shadow-2xs">
              <Layers className="w-3.5 h-3.5" />
              <span>
                {isTa
                  ? "நிர்வாகத்தால் வெளியிடப்பட்ட நேரடி பிரிவுகள்"
                  : "Browse by Citizen Category • Direct Eligibility & CSC Flow"}
              </span>
            </div>
            <h2
              id="quick-access-heading"
              className="text-2xl sm:text-3xl font-extrabold text-[#0B2D55] tracking-tight"
            >
              {isTa ? `நமது ${totalCount} முக்கிய சேவைப் பிரிவுகள்` : `Our ${totalCount} Service Categories`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isTa
                ? "பிரிவில் உள்ள எந்த சேவையையும் கிளிக் செய்து தகுதி சரிபார்த்து நேரடியாக CSC ஸ்லாட் முன்பதிவு செய்யுங்கள்."
                : "Click Explore on any category to start with Eligibility & Required Documents, or pick a live service below."}
            </p>
          </div>
          <Link
            href="/services"
            className="self-start md:self-auto px-4 py-2 rounded-lg bg-white hover:bg-[#EAF3FF] border border-slate-300 hover:border-[#00529B] text-[#0B2D55] text-xs font-bold inline-flex items-center gap-1.5 transition-all shrink-0 shadow-2xs"
          >
            <span>{isTa ? "அனைத்து பிரிவுகளும்" : "Explore All Categories"}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#00529B]" />
          </Link>
        </div>

        {/* Dynamic Category Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {coreTilesWithLiveServices.map(({ tile, liveServices }) => {
            const visual = CATEGORY_VISUALS[tile.id] || CATEGORY_VISUALS.services;
            const Icon = visual.icon;
            const hasLive = liveServices.length > 0;
            const itemsToShow = hasLive
              ? liveServices.slice(0, 3).map((svc) => ({
                  label: isTa ? svc.title_ta : svc.title_en,
                  href:
                    svc.service_type === "scheme"
                      ? `/book?service=${encodeURIComponent(svc.slug)}&kind=scheme`
                      : `/book?service=${encodeURIComponent(svc.slug)}`,
                  isDirectBook: true,
                }))
              : (isTa ? tile.fallbackBullets_ta : tile.fallbackBullets_en).map((b) => ({
                  ...b,
                  isDirectBook: false,
                }));

            return (
              <div
                key={tile.id}
                className="group bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs card-hover-shadow hover:border-[#00529B] flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                  >
                    <Icon className={`w-5 h-5 ${visual.iconColor}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5 mb-0.5">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-[#EAF3FF] text-[#00529B] text-[10px] font-extrabold leading-none">
                        {tile.num}
                      </span>
                      {hasLive && (
                        <span className="text-[10px] font-bold text-[#00529B] bg-[#EAF3FF] px-2 py-0.5 rounded-full">
                          {liveServices.length} {isTa ? "நேரடி" : "live"}
                        </span>
                      )}
                    </div>
                    <h3 className="text-[15px] font-extrabold text-[#0B2D55] leading-snug line-clamp-2">
                      {isTa ? tile.title_ta : tile.title_en}
                    </h3>
                    <p
                      lang={isTa ? "en" : "ta"}
                      className="text-[11px] font-semibold text-slate-500 mt-0.5 leading-snug line-clamp-1 font-tamil"
                    >
                      {isTa ? tile.title_en : tile.title_ta}
                    </p>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2 pt-1.5 border-t border-slate-100">
                  <ul className="space-y-1.5 text-[11px] text-slate-600 min-w-0 flex-1">
                    {itemsToShow.map((item) => (
                      <li key={item.label} className="truncate">
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1.5 max-w-full hover:text-[#00529B] transition-colors group/link"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              item.isDirectBook ? "bg-[#16A36A]" : "bg-[#00529B]"
                            }`}
                          />
                          <span className="truncate font-medium group-hover/link:underline">
                            {item.label}
                          </span>
                          {item.isDirectBook && (
                            <CalendarCheck2 className="w-3 h-3 text-[#00529B] opacity-0 group-hover/link:opacity-100 shrink-0 transition-opacity" />
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={`/services?category=${encodeURIComponent(tile.id)}&flow=eligibility`}
                    className="shrink-0 min-h-[40px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] active:scale-95 text-white text-xs font-bold shadow-2xs transition-all"
                  >
                    <span>{isTa ? "தகுதி பார்" : "Explore"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}

          {/* Dynamically Uploaded Admin Custom Categories */}
          {customAdminCategories.map(({ category, num, liveServices }) => (
            <div
              key={category.id}
              className="group bg-white rounded-2xl border-2 border-blue-200/80 p-5 shadow-xs hover:shadow-md hover:border-[#1267C5] transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl border border-blue-200 bg-[#EAF3FF] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#1267C5]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5 mb-0.5">
                    <span className="inline-block px-1.5 py-0.5 rounded bg-[#1267C5] text-white text-[10px] font-extrabold leading-none">
                      {num}
                    </span>
                    <span className="text-[10px] font-bold text-[#16A36A] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      {liveServices.length} {isTa ? "சேவைகள்" : "services"}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-extrabold text-[#172B4D] leading-snug line-clamp-2">
                    {isTa ? category.name_ta || category.name_en : category.name_en}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500 mt-0.5 leading-snug line-clamp-1 font-tamil">
                    {isTa ? category.name_en : category.name_ta || category.description_en}
                  </p>
                </div>
              </div>

              <div className="flex items-end justify-between gap-2 pt-1">
                <ul className="space-y-1.5 text-[11px] text-slate-600 min-w-0 flex-1">
                  {liveServices.length > 0 ? (
                    liveServices.slice(0, 3).map((svc) => (
                      <li key={svc.id} className="truncate">
                        <Link
                          href={
                            svc.service_type === "scheme"
                              ? `/book?service=${encodeURIComponent(svc.slug)}&kind=scheme`
                              : `/book?service=${encodeURIComponent(svc.slug)}`
                          }
                          className="inline-flex items-center gap-1.5 max-w-full hover:text-[#1267C5] transition-colors group/link"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16A36A] shrink-0" />
                          <span className="truncate font-semibold group-hover/link:underline">
                            {isTa ? svc.title_ta : svc.title_en}
                          </span>
                        </Link>
                      </li>
                    ))
                  ) : (
                    <li className="text-slate-500 truncate">
                      {isTa
                        ? category.description_ta || "சேவைகள் விரைவில்"
                        : category.description_en || "Admin curated category"}
                    </li>
                  )}
                </ul>

                <Link
                  href={`/services?category=${encodeURIComponent(category.id)}&flow=eligibility`}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2D55] hover:bg-[#1267C5] active:scale-95 text-white text-[11px] font-bold shadow-xs transition-all"
                >
                  <span>{isTa ? "தகுதி பார்" : "Explore"}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Clean Bottom Trust & Direct CSC Booking CTA Strip */}
        <div className="bg-[#0B2D55] rounded-2xl p-5 sm:px-7 sm:py-5 text-white shadow-lg border border-blue-900/50 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 flex-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold leading-snug">
                  {isTa ? "நம்பகமான தளம்" : "Secure & Trusted"}
                </div>
                <div className="text-[10px] text-blue-200 leading-snug line-clamp-2">
                  {isTa ? "சரிபார்க்கப்பட்ட அரசு தகவல்" : "Verified Official Data"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold leading-snug">
                  {isTa ? "அதிவேக சேவை" : "Super Fast"}
                </div>
                <div className="text-[10px] text-blue-200 leading-snug line-clamp-2">
                  {isTa ? "உடனடி தகுதி & ஆவண சரிபார்ப்பு" : "Instant Eligibility & Docs"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4 text-sky-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold leading-snug">
                  {isTa ? "மக்கள் மையம்" : "Citizen First"}
                </div>
                <div className="text-[10px] text-blue-200 leading-snug line-clamp-2">
                  {isTa ? "ஆன்லைன் & நேரடி ஸ்லாட்கள்" : "Online & Walk-In Slots"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold leading-snug">
                  {isTa ? "தமிழ் & ஆங்கிலம்" : "Proudly Tamil"}
                </div>
                <div className="text-[10px] text-blue-200 leading-snug line-clamp-2">
                  {isTa ? "இருமொழி வழிகாட்டுதல்" : "Tamil & English Support"}
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/book"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFB800] hover:bg-amber-400 text-[#0B2D55] text-xs sm:text-sm font-extrabold shadow-md transition-colors"
          >
            <span>{isTa ? "அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு" : "Book Nearby CSC Slot Today"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};
