"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
import { FeedbackModal } from "./FeedbackModal";
import {
  ArrowUpRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Globe,
  HelpCircle,
  MapPin,
  MessageSquare,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export const Footer: React.FC = () => {
  const { language, t } = useLanguage();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const isTa = language === "ta";

  const citizenLinks = [
    { href: "/", ta: "முகப்பு", en: "Home" },
    { href: "/services", ta: "அரசு சேவைகள்", en: "Government Services" },
    { href: "/schemes", ta: "அரசு நலத்திட்டங்கள்", en: "Welfare Schemes" },
    { href: "/book", ta: "CSC ஆன்லைன் ஸ்லாட் முன்பதிவு", en: "Book CSC Slot" },
    { href: "/track", ta: "டிக்கெட் & வரிசை நிலை அறிய", en: "Track CSC Ticket" },
    { href: "/daily-updates", ta: "தினசரி அறிவிப்புகள் (My Day)", en: "Daily Updates (My Day)" },
    { href: "/assistant", ta: "MAKKAL AI உதவியாளர்", en: "AI Assistant" },
  ];

  const directoryLinks = [
    { href: "/jobs", ta: "அரசு வேலைவாய்ப்புகள்", en: "Government Jobs" },
    { href: "/scholarships", ta: "மாணவர் கல்வி உதவித்தொகைகள்", en: "Student Scholarships" },
    { href: "/documents", ta: "தேவையான ஆவணப் பட்டியல்", en: "Required Documents" },
    { href: "/guides", ta: "படிப்படியான வழிகாட்டிகள்", en: "Step-by-Step Guides" },
    { href: "/districts", ta: "மாவட்ட வாரியான சேவைகள்", en: "Tamil Nadu Districts" },
    { href: "/csc-centres", ta: "அங்கீகரிக்கப்பட்ட CSC மையங்கள்", en: "Verified CSC Centres" },
  ];

  return (
    <>
      <footer className="bg-[#07152D] text-white border-t border-white/10">
        {/* Subtle top accent strip */}
        <div className="h-1 w-full bg-gradient-to-r from-[#0066CC] via-[#FFB800] to-[#10B981]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          {/* Main 4-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-white/10">
            {/* Column 1: Brand & Civic Mission (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              <Link href="/" className="inline-flex items-center space-x-3 group">
                <div className="w-[52px] h-[52px] rounded-full flex items-center justify-center shrink-0 drop-shadow-[0_0_16px_rgba(0,140,255,0.35)] transition-transform group-hover:scale-105">
                  <Image
                    src="/assets/icon-192x192.png"
                    alt="MAKKAL AI Official Logo"
                    width={52}
                    height={52}
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-2xl tracking-tight text-white">
                      MAKKAL <span className="text-[#FFB800]">AI</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      TN Civic
                    </span>
                  </div>
                  <div className="text-xs text-blue-200 mt-0.5">
                    {isTa
                      ? "தமிழ்நாடு அரசு சேவைகளுக்கான AI வழிகாட்டி"
                      : "Tamil Nadu Digital Citizen Super Platform"}
                  </div>
                </div>
              </Link>

              <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
                {isTa
                  ? "தமிழ்நாட்டு குடிமக்கள் அரசு சேவைகள், நலத்திட்டத் தகுதி, ஆவணங்கள் மற்றும் அருகிலுள்ள CSC மைய ஸ்லாட் முன்பதிவைத் தமிழ் & ஆங்கிலத்தில் எளிதாகப் பெற உதவும் தன்னாட்சித் தளம்."
                  : "An independent bilingual civic platform helping Tamil Nadu citizens check scheme eligibility, verify document checklists, stay updated daily, and book verified nearby CSC slots."}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/10 text-amber-300 border border-white/15">
                  <Sparkles className="w-3 h-3" />
                  <span>{t("tagline")}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-200 border border-blue-400/20">
                  <MapPin className="w-3 h-3 text-emerald-400" />
                  <span>{isTa ? "38 மாவட்டங்கள்" : "38 Districts"}</span>
                </span>
              </div>
            </div>

            {/* Column 2: Citizen Services & Portals (2.5 -> 3 cols) */}
            <div className="lg:col-span-3 space-y-3.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                {isTa ? "குடிமக்கள் சேவைகள்" : "Citizen Portals"}
              </h2>
              <ul className="space-y-2 text-xs sm:text-[13px] text-blue-100/85">
                {citizenLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="hover:text-white hover:translate-x-0.5 inline-flex items-center gap-1.5 transition-all"
                    >
                      <span className="w-1 h-1 rounded-full bg-amber-400/70" aria-hidden="true" />
                      <span>{isTa ? item.ta : item.en}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Information & SEO Directories (2 cols -> 2) */}
            <div className="lg:col-span-2 space-y-3.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                {isTa ? "தகவல் & வழிகாட்டிகள்" : "Directories"}
              </h2>
              <ul className="space-y-2 text-xs sm:text-[13px] text-blue-100/85">
                {directoryLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="hover:text-white hover:translate-x-0.5 inline-flex items-center gap-1.5 transition-all"
                    >
                      <span className="w-1 h-1 rounded-full bg-blue-400/70" aria-hidden="true" />
                      <span>{isTa ? item.ta : item.en}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Why MAKKAL AI, Helpdesk & CSC Partners (3 cols) */}
            <div className="lg:col-span-3 space-y-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                {t("needHelp")}
              </h2>

              <ul className="space-y-2 text-xs text-blue-100/85">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{t("whyPoint1")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{t("whyPoint2")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {isTa ? "5 நிமிட ஆன்லைன் CSC ஸ்லாட் முன்பதிவு" : "5-Min Hold Online CSC Slot Booking"}
                  </span>
                </li>
              </ul>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs">
                <a
                  href="tel:1100"
                  className="flex items-center justify-between text-blue-100 hover:text-white transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t("helpline")}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                    24x7
                  </span>
                </a>
                <a
                  href="https://www.tn.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-amber-300 hover:text-amber-200 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-blue-300" />
                    <span>{t("officialPortal")}</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  onClick={() => setFeedbackOpen(true)}
                  variant="outline"
                  size="sm"
                  className="bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl px-3.5 py-2 text-xs flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t("giveFeedback")}</span>
                </Button>
                <Link
                  href="/csc/login"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/25 text-amber-300 text-xs font-bold transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{isTa ? "CSC மையம்" : "CSC Portal"}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Utility & Language Strip */}
          <div className="py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-blue-100/90">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link href="/book" className="inline-flex items-center gap-1.5 text-amber-300 font-bold hover:underline">
                <CalendarCheck2 className="w-3.5 h-3.5" />
                <span>{isTa ? "உடனடி CSC முன்பதிவு" : "Instant CSC Slot"}</span>
              </Link>
              <Link href="/track" className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
                <Ticket className="w-3.5 h-3.5 text-blue-300" />
                <span>{isTa ? "டிக்கெட் நிலை" : "Track Ticket"}</span>
              </Link>
              <Link href="/help" className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
                <HelpCircle className="w-3.5 h-3.5 text-emerald-300" />
                <span>{isTa ? "கேள்வி-பதில் (FAQs)" : "FAQs & Helplines"}</span>
              </Link>
              <Link href="/csc/register" className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
                <Building2 className="w-3.5 h-3.5 text-purple-300" />
                <span>{isTa ? "புதிய CSC இணைப்பு" : "Partner Onboarding"}</span>
              </Link>
            </div>

            <div className="flex items-center gap-3 font-semibold">
              <span className="text-blue-200/70">{isTa ? "மொழிப் பதிப்புகள்:" : "Edition:"}</span>
              <Link href="/ta" hrefLang="ta-IN" className="hover:text-amber-300 transition-colors">
                தமிழ் (/ta)
              </Link>
              <span aria-hidden="true" className="text-white/20">
                |
              </span>
              <Link href="/en" hrefLang="en-IN" className="hover:text-amber-300 transition-colors">
                English (/en)
              </Link>
            </div>
          </div>

          {/* Independent Civic Disclaimer Note */}
          <div className="py-4 text-[11px] text-blue-100/80 leading-relaxed border-b border-white/10 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isTa
                ? "பொறுப்புத் துறப்பு: MAKKAL AI என்பது குடிமக்களுக்கான தன்னாட்சி தகவல் மற்றும் வழிகாட்டுதல் தொழில்நுட்ப தளமாகும். இது தமிழ்நாடு அரசின் அதிகாரப்பூர்வ இணையதளம் அல்ல. அதிகாரப்பூர்வ விண்ணப்பங்கள் மற்றும் இறுதி விதிகளுக்கு பயனர்கள் tn.gov.in மற்றும் tnesevai.tn.gov.in தளங்களை அணுகுமாறு பரிந்துரைக்கப்படுகிறார்கள்."
                : "Disclaimer: MAKKAL AI is an independent public-interest civic technology platform. It is not affiliated with or endorsed by the Government of Tamil Nadu. Citizens are advised to verify final official notifications and submit statutory filings on tn.gov.in or tnesevai.tn.gov.in."}
            </span>
          </div>

          {/* Bottom Legal & Attribution Row */}
          <div className="pt-6 flex flex-col md:flex-row items-center justify-between text-xs text-blue-100/90 gap-4">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-center sm:text-left">
              <span>{isTa ? "© 2026 MAKKAL AI." : "© 2026 MAKKAL AI."}</span>
              <span className="text-white/25" aria-hidden="true">
                •
              </span>
              <span>{t("copyright")}</span>
              <span className="text-white/25" aria-hidden="true">
                •
              </span>
              <span className="text-[11px] text-blue-100 inline-flex items-center gap-1">
                <span>Powered by</span>
                <strong className="text-amber-400 font-bold tracking-wide">SAISNOVA Technologies</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-medium">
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
            </div>
          </div>
        </div>
      </footer>

      {/* Citizen Feedback Modal */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
};
