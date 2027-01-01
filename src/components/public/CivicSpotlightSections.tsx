"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import type { PublicCscCenter } from "@/types/csc";
import {
  ArrowRight,
  Bot,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  FileCheck2,
  Headphones,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";

interface DistrictCscSpotlightProps {
  centers?: PublicCscCenter[];
}

export const DistrictCscSpotlight: React.FC<DistrictCscSpotlightProps> = ({ centers = [] }) => {
  const { language } = useLanguage();
  const isTa = language === "ta";

  const districtGroups = React.useMemo(() => {
    const map = new Map<
      string,
      {
        district: string;
        centers: PublicCscCenter[];
        totalDesks: number;
        totalSlotsToday: number;
        openRange: string;
      }
    >();

    for (const c of centers) {
      const key = c.district.trim();
      const existing = map.get(key);
      if (existing) {
        existing.centers.push(c);
        existing.totalDesks += Math.max(c.countersCount || 1, 1);
        existing.totalSlotsToday += c.openSlotsToday ?? 0;
      } else {
        map.set(key, {
          district: key,
          centers: [c],
          totalDesks: Math.max(c.countersCount || 1, 1),
          totalSlotsToday: c.openSlotsToday ?? 0,
          openRange: `${c.openTime} – ${c.closeTime}`,
        });
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.centers.length - a.centers.length || b.totalDesks - a.totalDesks)
      .slice(0, 4);
  }, [centers]);

  return (
    <section
      aria-labelledby="district-csc-heading"
      className="py-12 sm:py-16 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: 2x2 Elevated White District Summary Cards (handles multiple CSCs per district) */}
          <div className="lg:col-span-6 relative">
            <div className="rounded-3xl bg-[#EDF5FF] border border-blue-100 p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                {districtGroups.length > 0 ? (
                  districtGroups.map((grp, idx) => {
                    const first = grp.centers[0];
                    const multiCount = grp.centers.length;
                    const sampleNames = grp.centers
                      .slice(0, 2)
                      .map((c) => (isTa && c.centerName_ta ? c.centerName_ta : c.centerName))
                      .join(" • ");
                    return (
                      <Link
                        key={grp.district}
                        href={
                          multiCount > 1
                            ? `/csc-centres/${encodeURIComponent(grp.district.toLowerCase().replace(/\s+/g, "-"))}`
                            : `/book?district=${encodeURIComponent(grp.district)}&centerId=${encodeURIComponent(first.id)}`
                        }
                        className={`bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs card-hover-shadow hover:border-[#00529B] transition-all flex flex-col justify-between gap-2.5 ${
                          idx % 2 === 1 ? "sm:translate-y-3" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] border border-blue-200/70 flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5 text-[#00529B]" />
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                            {multiCount} {isTa ? (multiCount === 1 ? "மையம்" : "CSC மையங்கள்") : multiCount === 1 ? "CSC Centre" : "CSC Centres"}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-[#0B2D55] truncate">
                            {grp.district}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-600 line-clamp-1 mt-0.5">
                            {multiCount > 2
                              ? `${sampleNames} (+${multiCount - 2})`
                              : sampleNames}
                          </div>
                          <div className="text-[10.5px] text-slate-500 mt-1 flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 text-[#00529B] shrink-0" />
                              <span className="truncate">
                                {grp.totalDesks} {isTa ? "டெஸ்க்குகள்" : "Desks"}
                              </span>
                            </span>
                            {grp.totalSlotsToday > 0 && (
                              <span className="text-emerald-700 font-bold shrink-0">
                                {grp.totalSlotsToday} {isTa ? "இன்று காலி" : "open today"}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  ["Chennai", "Coimbatore", "Madurai", "Tiruvannamalai"].map((dist, idx) => (
                    <Link
                      key={dist}
                      href={`/districts/${dist.toLowerCase()}`}
                      className={`bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs card-hover-shadow hover:border-[#00529B] transition-all flex flex-col justify-between gap-2.5 ${
                        idx % 2 === 1 ? "sm:translate-y-3" : ""
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] border border-blue-200/70 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-[#00529B]" />
                      </div>
                      <div>
                        <div className="text-sm font-extrabold text-[#0B2D55]">{dist}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {isTa ? "மாவட்ட வழிகாட்டிகள் • CSC இணைப்பு" : "District Guides • Onboarding Open"}
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right: Heading + Description + Clean Pill Action */}
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF3FF] text-[#00529B] text-[11px] font-extrabold">
              <MapPin className="w-3.5 h-3.5" />
              <span>{isTa ? "தமிழ்நாடு மாவட்ட வாரியான சேவைகள்" : "District-Wise Citizen Access"}</span>
            </span>

            <h2
              id="district-csc-heading"
              className="text-2xl sm:text-3xl font-extrabold text-[#0B2D55] tracking-tight"
            >
              {isTa
                ? "மாவட்ட வாரியான சேவைகள் & CSC மையங்கள்"
                : "Services & Approved CSCs by District"}
            </h2>

            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              {isTa
                ? "உங்கள் மாவட்டத்தில் உள்ள நிர்வாகத்தால் சரிபார்க்கப்பட்ட CSC மையங்களைத் தேர்ந்தெடுத்து, தகுதி மற்றும் ஆவணங்களைச் சரிபார்த்து காத்திருப்பு இல்லாமல் 5 நிமிட ஹோல்ட் உடன் ஸ்லாட் முன்பதிவு செய்யுங்கள்."
                : "Discover Admin-verified CSC centres across Tamil Nadu districts, compare desk availability in real time, and reserve an online appointment slot in seconds without standing in queue."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/csc-centres"
                className="min-h-[42px] px-5 py-2.5 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] active:scale-95 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-all"
              >
                <span>{isTa ? "CSC மையங்களைப் பார்" : "Explore CSC Centres"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/districts"
                className="min-h-[42px] px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2D55] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all"
              >
                <span>{isTa ? "38 மாவட்டங்கள்" : "All 38 Districts"}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PlatformBenefitsBand: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === "ta";

  const benefits = [
    {
      icon: Layers,
      title_en: "All Services & Schemes in One Place",
      title_ta: "அனைத்து சேவைகள் & திட்டங்கள் ஒரே இடத்தில்",
      tags: isTa
        ? ["வருவாய்த் துறை", "நலத்திட்டங்கள்", "கல்வி & உதவித்தொகை", "விவசாயம்"]
        : ["Certificates", "Welfare Schemes", "Education & Scholarships", "MSME & Utility"],
    },
    {
      icon: CheckCircle2,
      title_en: "Interactive Eligibility & Document Polls",
      title_ta: "எளிய தகுதி & ஆவணச் சரிபார்ப்பு",
      tags: isTa
        ? ["ஆம் / இல்லை கேள்விகள்", "ஆவணப் பட்டியல்", "சரிபார்க்கப்பட்ட தகவல்கள்", "தமிழ் + English"]
        : ["Yes / No Readiness", "Required Originals", "Zero Jargon Rules", "Bilingual Guides"],
    },
    {
      icon: CalendarCheck2,
      title_en: "Movie-Style 5-Min CSC Desk Booking",
      title_ta: "5 நிமிட ஆன்லைன் CSC டெஸ்க் முன்பதிவு",
      tags: isTa
        ? ["V1-V4 இருக்கைகள்", "உடனடி ஹோல்ட்", "அங்கீகரிக்கப்பட்ட மையங்கள்", "இலவச புக்கிங்"]
        : ["Desk V1–V4 Seats", "5-Min Server Hold", "Approved Centres", "₹0 Booking Fee"],
    },
    {
      icon: Ticket,
      title_en: "CSC Approval & Live Queue Tracking",
      title_ta: "CSC ஒப்புதல் & நேரடி டிக்கெட் கண்காணிப்பு",
      tags: isTa
        ? ["உடனடி ஒப்புதல் நிலை", "QR நுழைவுச் சீட்டு", "ரசீது பதிவிறக்கம்", "WhatsApp பகிர்வு"]
        : ["Approval Status", "QR Entry Pass", "Receipt Download", "Shareable Ticket"],
    },
  ];

  return (
    <section
      aria-labelledby="benefits-band-heading"
      className="py-12 sm:py-16 bg-gradient-to-br from-[#0B4A8F] via-[#00529B] to-[#0B2D55] text-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left 8 Cols: Title + 2x2 White Benefit Cards (UMANG Signature Band) */}
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-2">
              <h2
                id="benefits-band-heading"
                className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
              >
                {isTa ? "MAKKAL AI பயன்படுத்துவதன் நன்மைகள்" : "Benefits of MAKKAL AI"}
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                {isTa
                  ? "தமிழ்நாடு குடிமக்களுக்கு அரசு சேவைத் தகவல்கள், தகுதி சரிபார்ப்பு மற்றும் அருகிலுள்ள CSC மைய முன்பதிவுகளை விரைவாகவும் வெளிப்படையாகவும் வழங்கும் ஒரே தளம்."
                  : "A citizen-first civic super platform giving fast, transparent access to verified public service eligibility, document checklists, and CSC desk appointments across Tamil Nadu."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {benefits.map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.title_en}
                    className="bg-white text-[#172B4D] rounded-2xl p-4 sm:p-5 shadow-md space-y-3 border border-white/20"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#00529B]" />
                      </div>
                      <h3 className="text-sm font-extrabold text-[#0B2D55] leading-snug pt-1">
                        {isTa ? b.title_ta : b.title_en}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {b.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 4 Cols: Clean Citizen Trust / Quick Start Card */}
          <div className="lg:col-span-4">
            <div className="rounded-3xl bg-white/10 border border-white/20 backdrop-blur-sm p-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB800] text-[#0B2D55] text-[11px] font-extrabold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isTa ? "வெளிப்படையான சேவை" : "Citizen-First Design"}</span>
              </div>
              <h3 className="text-xl font-extrabold text-white leading-snug">
                {isTa
                  ? "CSC மையத்திற்கு செல்வதற்கு முன் எல்லாம் தயாராக இருக்கட்டும்"
                  : "Arrive at Your CSC Centre Fully Prepared"}
              </h3>
              <ul className="space-y-2.5 text-xs text-blue-100">
                <li className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#FFB800] shrink-0" />
                  <span>
                    {isTa
                      ? "விடுபட்ட ஆவணங்களால் திரும்பி வர வேண்டிய அவசியமில்லை"
                      : "Avoid repeat trips from missing original documents"}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CalendarCheck2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>
                    {isTa
                      ? "உங்கள் நேரத்திற்கு ஏற்ப டெஸ்க் V1-V4 முன்பதிவு"
                      : "Choose your exact desk & time window online"}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>
                    {isTa
                      ? "தமிழ் & ஆங்கிலம் AI உதவியாளர் 24x7"
                      : "24x7 Tamil & English AI Civic Assistant"}
                  </span>
                </li>
              </ul>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  href="/book"
                  className="flex-1 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#0B2D55] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>{isTa ? "இப்போதே புக் செய்க" : "Book CSC Now"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/schemes"
                  className="min-h-[42px] px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center transition-colors"
                >
                  {isTa ? "திட்டங்கள்" : "Schemes"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const NeedHelpSupportBanner: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === "ta";

  return (
    <section className="py-10 sm:py-12 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#F6FAFF] border border-blue-200/80 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xs">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-blue-200 text-[#00529B] text-[11px] font-bold">
              <Headphones className="w-3.5 h-3.5" />
              <span>{isTa ? "24x7 குடிமக்கள் உதவி" : "Citizen Assistance & Support"}</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2D55]">
              {isTa ? "ஒரு சேவையில் உதவி தேவையா?" : "Need help with a service?"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isTa
                ? "தகுதி, ஆவணங்கள் அல்லது CSC ஸ்லாட் முன்பதிவு பற்றி தமிழிலோ ஆங்கிலத்திலோ MAKKAL AI உதவியாளரிடம் உடனே கேளுங்கள் அல்லது உங்கள் டிக்கெட் நிலையைக் கண்காணியுங்கள்."
                : "Ask our bilingual AI Assistant in Tamil or English for step-by-step document clarity, check FAQs, or track your CSC ticket status anytime."}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <Link
                href="/assistant"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Bot className="w-4 h-4 text-[#FFB800]" />
                <span>{isTa ? "AI உதவியாளரிடம் கேளுங்கள்" : "Ask AI Assistant"}</span>
              </Link>
              <Link
                href="/help"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2D55] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>{isTa ? "உதவி மையம் (FAQs)" : "Help & FAQs"}</span>
              </Link>
              <Link
                href="/track"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>{isTa ? "டிக்கெட் நிலை அறிய" : "Track CSC Ticket"}</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full lg:w-auto shrink-0">
            <div className="rounded-2xl bg-white border border-blue-100 p-4 text-center shadow-2xs">
              <Bot className="w-7 h-7 text-[#00529B] mx-auto mb-1.5" />
              <div className="text-xs font-extrabold text-[#0B2D55]">
                {isTa ? "தமிழ் + English" : "Tamil & English"}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">
                {isTa ? "உடனடி AI பதில்" : "Instant AI Guide"}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-blue-100 p-4 text-center shadow-2xs">
              <Ticket className="w-7 h-7 text-emerald-600 mx-auto mb-1.5" />
              <div className="text-xs font-extrabold text-[#0B2D55]">
                {isTa ? "டிக்கெட் நிலை" : "Live Tracker"}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">
                {isTa ? "நேரடி CSC வரிசை" : "Track Any Booking"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
