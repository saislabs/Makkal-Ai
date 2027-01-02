"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { MakkalWordmark } from "@/components/shared/MakkalWordmark";
import { FeedbackModal } from "./FeedbackModal";
import {
  ArrowUp,
  ArrowUpRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Globe,
  Languages,
  Lock,
  MapPin,
  MessageSquare,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

export const Footer: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const isTa = language === "ta";

  const citizenLinks = [
    { href: "/", ta: "முகப்பு", en: "Home" },
    { href: "/services", ta: "அரசு சேவைகள்", en: "Government Services" },
    { href: "/schemes", ta: "அரசு நலத்திட்டங்கள்", en: "Welfare Schemes" },
    { href: "/daily-updates", ta: "தினசரி அறிவிப்புகள் (My Day)", en: "Daily Updates (My Day)" },
    { href: "/assistant", ta: "MAKKAL AI உதவியாளர்", en: "AI Assistant" },
    { href: "/book", ta: "CSC ஆன்லைன் ஸ்லாட் முன்பதிவு", en: "Book CSC Slot" },
    { href: "/track", ta: "டிக்கெட் & வரிசை நிலை அறிய", en: "Track CSC Ticket" },
  ];

  const directoryLinks = [
    { href: "/jobs", ta: "அரசு வேலைவாய்ப்புகள்", en: "Government Jobs" },
    { href: "/scholarships", ta: "மாணவர் கல்வி உதவித்தொகைகள்", en: "Student Scholarships" },
    { href: "/documents", ta: "தேவையான ஆவணப் பட்டியல்", en: "Required Documents" },
    { href: "/guides", ta: "படிப்படியான வழிகாட்டிகள்", en: "Step-by-Step Guides" },
    { href: "/districts", ta: "மாவட்ட வாரியான சேவைகள்", en: "Tamil Nadu Districts" },
    { href: "/csc-centres", ta: "அங்கீகரிக்கப்பட்ட CSC மையங்கள்", en: "Verified CSC Centres" },
  ];

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      {/* Mobile & Tablet (< lg): Hide website footer for clean native-app spacing above MobileBottomNav */}
      <div className="h-28 lg:hidden" aria-hidden="true" />

      <footer className="hidden lg:block relative bg-[#07152D] text-white border-t border-white/10 overflow-hidden">
        {/* Top brand accent bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#0066CC] via-[#FFB800] to-[#10B981]" />

        {/* Subtle ambient corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-[#0066CC]/15 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-24 lg:pb-8">
          {/* Compact Pre-Footer Citizen & Partner CTA Banner */}
          <div className="mb-10 rounded-2xl bg-gradient-to-r from-[#0B2D55] via-[#103869] to-[#0B2D55] border border-white/15 p-5 sm:p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {isTa ? "தமிழ்நாடு குடிமக்கள் சேவை தளம்" : "Tamil Nadu Digital Citizen Gateway"}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                {isTa
                  ? "தகுதியைச் சரிபார்த்து அருகிலுள்ள CSC மைய ஸ்லாட்டை உடனே முன்பதிவு செய்யுங்கள்"
                  : "Check service eligibility & reserve a verified nearby CSC desk slot"}
              </h2>
              <p className="text-xs text-blue-100/80 leading-relaxed">
                {isTa
                  ? "100% இலவச தளம் • 5 நிமிட ஆன்லைன் ஸ்லாட் முன்பதிவு • தமிழ் & ஆங்கில ஆவண வழிகாட்டுதல்"
                  : "₹0 platform fee • 5-minute server-held online slot • Bilingual document & eligibility guides"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/book"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#07152D] text-xs sm:text-sm font-extrabold shadow-sm transition-colors"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>{isTa ? "CSC ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}</span>
              </Link>
              <Link
                href="/csc/register"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs sm:text-sm font-bold transition-colors"
              >
                <Building2 className="w-4 h-4 text-amber-300" />
                <span>{isTa ? "CSC மையம் இணைக்க" : "Partner Your CSC"}</span>
              </Link>
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-transparent hover:bg-white/10 text-blue-100 hover:text-white border border-white/15 text-xs font-semibold transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-emerald-300" />
                <span>{t("giveFeedback")}</span>
              </button>
            </div>
          </div>

          {/* Main 4-Column Navigation Grid (Zero Duplicate Links) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-9 border-b border-white/10">
            {/* Column 1: Brand, Mission & Bilingual Toggle */}
            <div className="lg:col-span-4 space-y-4">
              <Link
                href="/"
                className="inline-flex items-center group transition-transform hover:scale-[1.02]"
              >
                <MakkalWordmark variant="light" size="lg" />
              </Link>

              <p className="text-[13px] text-blue-100/80 leading-relaxed">
                {isTa
                  ? "தமிழ்நாட்டு குடிமக்கள் அரசு சேவைகள், நலத்திட்டத் தகுதி, ஆவணங்கள் மற்றும் அருகிலுள்ள CSC மைய ஸ்லாட் முன்பதிவைத் தமிழ் & ஆங்கிலத்தில் எளிதாகப் பெற உதவும் தன்னாட்சித் தளம்."
                  : "An independent bilingual civic platform helping Tamil Nadu citizens verify eligibility, prepare required documents, follow daily updates, and book approved CSC slots."}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-100 border border-blue-400/25">
                  <MapPin className="w-3 h-3 text-emerald-400" />
                  <span>{isTa ? "38 மாவட்டங்கள்" : "38 Districts"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-200 border border-emerald-400/25">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>{isTa ? "100% இலவச அணுகல்" : "100% Free Citizen Access"}</span>
                </span>
              </div>

              {/* Interactive Bilingual Edition Pill + Crawlable /ta & /en Links */}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/15">
                  <span className="px-2 text-[11px] text-blue-200/80 inline-flex items-center gap-1">
                    <Languages className="w-3.5 h-3.5 text-amber-300" />
                  </span>
                  <button
                    type="button"
                    onClick={() => setLanguage("ta")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      isTa
                        ? "bg-[#FFB800] text-[#07152D]"
                        : "text-blue-100 hover:bg-white/10"
                    }`}
                  >
                    தமிழ்
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      !isTa
                        ? "bg-[#0066CC] text-white"
                        : "text-blue-100 hover:bg-white/10"
                    }`}
                  >
                    English
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-blue-200/70">
                  <Link href="/ta" hrefLang="ta-IN" className="hover:text-amber-300 underline-offset-2 hover:underline">
                    /ta
                  </Link>
                  <span aria-hidden="true">•</span>
                  <Link href="/en" hrefLang="en-IN" className="hover:text-amber-300 underline-offset-2 hover:underline">
                    /en
                  </Link>
                </div>
              </div>
            </div>

            {/* Column 2: Citizen Services */}
            <div className="lg:col-span-3 space-y-3.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                {isTa ? "குடிமக்கள் சேவைகள்" : "Citizen Services"}
              </h3>
              <ul className="space-y-2 text-[13px] text-blue-100/85">
                {citizenLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group inline-flex items-center gap-1.5 py-0.5 hover:text-white transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-amber-400/70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                      <span>{isTa ? item.ta : item.en}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Information & Directories */}
            <div className="lg:col-span-2 space-y-3.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                {isTa ? "தகவல் தொகுப்புகள்" : "Directories"}
              </h3>
              <ul className="space-y-2 text-[13px] text-blue-100/85">
                {directoryLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group inline-flex items-center gap-1.5 py-0.5 hover:text-white transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-blue-400/80 group-hover:translate-x-0.5 transition-transform shrink-0" />
                      <span>{isTa ? item.ta : item.en}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Portals, Official Sources & Trust Card */}
            <div className="lg:col-span-3 space-y-3.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                {isTa ? "தளங்கள் & அதிகாரப்பூர்வ இணைப்புகள்" : "Portals & Official Sources"}
              </h3>

              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/csc/login"
                    className="flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/30 text-amber-200 font-bold transition-colors"
                  >
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isTa ? "CSC உள்நுழைவு" : "CSC Login"}</span>
                  </Link>
                  <Link
                    href="/admin/login"
                    className="flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-blue-100 font-bold transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0 text-blue-300" />
                    <span>{isTa ? "Admin தளம்" : "Admin Portal"}</span>
                  </Link>
                </div>

                <div className="border-t border-white/10 pt-2.5 space-y-2">
                  <a
                    href="https://www.tn.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between text-amber-300 hover:text-amber-200 transition-colors py-0.5"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                      <span>{t("officialPortal")}</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <a
                    href="https://www.tnesevai.tn.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between text-blue-100 hover:text-white transition-colors py-0.5"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>{isTa ? "TN e-Sevai தளம்" : "TN e-Sevai: tnesevai.tn.gov.in"}</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>

                <div className="border-t border-white/10 pt-2.5 space-y-1.5 text-[11px] text-blue-100/80">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{t("whyPoint1")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      {isTa ? "5 நிமிட ஆன்லைன் CSC ஸ்லாட் முன்பதிவு" : "5-Min Hold Online CSC Slot Booking"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Independent Civic Disclaimer Card */}
          <div className="my-5 rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3.5 text-xs text-blue-100/80 leading-relaxed flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isTa
                ? "பொறுப்புத் துறப்பு: MAKKAL AI என்பது குடிமக்களுக்கான தன்னாட்சி தகவல் மற்றும் வழிகாட்டுதல் தொழில்நுட்ப தளமாகும். இது தமிழ்நாடு அரசின் அதிகாரப்பூர்வ இணையதளம் அல்ல. அதிகாரப்பூர்வ விண்ணப்பங்கள் மற்றும் இறுதி விதிகளுக்கு பயனர்கள் tn.gov.in மற்றும் tnesevai.tn.gov.in தளங்களை அணுகுமாறு பரிந்துரைக்கப்படுகிறார்கள்."
                : "Disclaimer: MAKKAL AI is an independent public-interest civic technology platform. It is not affiliated with or endorsed by the Government of Tamil Nadu. Citizens are advised to verify final official notifications and submit statutory filings on tn.gov.in or tnesevai.tn.gov.in."}
            </span>
          </div>

          {/* Bottom Copyright, Attribution, Legal Links & Back to Top */}
          <div className="pt-2 flex flex-col lg:flex-row items-center justify-between text-xs text-blue-100/90 gap-4">
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1.5 text-center lg:text-left">
              <span className="font-semibold text-white">© 2027 MAKKAL AI</span>
              <span className="text-white/25" aria-hidden="true">
                •
              </span>
              <span className="text-blue-100/80">{t("copyright")}</span>
              <span className="text-white/25" aria-hidden="true">
                •
              </span>
              <span className="text-[11px] text-blue-100 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
                <span>Powered by</span>
                <strong className="text-amber-400 font-bold tracking-wide">SAISNOVA Technologies</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium">
              <Link href="/about" className="hover:text-white transition-colors">
                {t("about")}
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors">
                {isTa ? "தொடர்புக்கு" : "Contact"}
              </Link>
              <Link href="/help" className="hover:text-white transition-colors">
                {t("help")}
              </Link>
              <Link href="/privacy" className="hover:text-white transition-colors">
                {t("privacyPolicy")}
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors">
                {t("termsOfUse")}
              </Link>
              <button
                type="button"
                onClick={scrollToTop}
                aria-label={isTa ? "மேலே செல்லவும்" : "Back to top"}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 font-bold text-[11px] transition-colors"
              >
                <ArrowUp className="w-3 h-3" />
                <span>{isTa ? "மேலே" : "Top"}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Citizen Feedback Modal */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
};
