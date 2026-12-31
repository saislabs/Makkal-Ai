"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import {
  Bot,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Headphones,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface HeroQuickChip {
  label_ta: string;
  label_en: string;
  href: string;
  kind: "service" | "scheme";
}

interface HeroProps {
  initialQuickChips?: HeroQuickChip[];
}

export const Hero: React.FC<HeroProps> = ({ initialQuickChips }) => {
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
      sub_ta: "உதவி எண் 1100",
    },
  ];

  return (
    <section className="relative bg-[#F8FAFC] pb-8">
      {/* Main Blue Gradient Super-Platform Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#050505] via-[#07152D] to-[#0052B4] text-white pt-10 pb-20 md:pt-14 md:pb-24">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FFB800_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute -top-36 -right-36 w-96 h-96 bg-[#008CFF]/30 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Accent Card: Tamil Nadu Digital for All */}
            <div className="hidden lg:flex lg:col-span-2 flex-col items-center justify-center text-center p-4 rounded-3xl bg-white/5 border border-blue-400/25 backdrop-blur-sm space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/20 border border-blue-300/40 flex items-center justify-center shadow-[0_0_24px_rgba(0,140,255,0.4)]">
                <MapPin className="w-8 h-8 text-[#FFB800]" />
              </div>
              <div className="text-xs font-extrabold text-white leading-snug">
                Tamil Nadu
                <span className="block text-amber-300">Digital for All</span>
              </div>
              <span className="text-[10px] text-blue-200">38 Districts Ready</span>
            </div>

            {/* Center Content: Headlines + Search */}
            <div className="lg:col-span-7 flex flex-col space-y-4 text-center lg:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  <Sparkles className="w-3.5 h-3.5 fill-amber-300 text-amber-300 shrink-0" />
                  <span>{t("tagline")}</span>
                </span>
                <span className="text-xs text-blue-100/90 font-semibold">
                  • {language === "ta" ? "உடனடி CSC ஸ்லாட் முன்பதிவுடன்" : "With Instant Online CSC Slot Booking"}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.12] text-white">
                MAKKAL <span className="text-[#FFB800]">AI</span>
                <span className="block text-2xl sm:text-3xl md:text-4xl font-extrabold text-blue-100 mt-1">
                  {language === "ta" ? "தமிழ்நாடு குடிமக்கள் சேவை தளம்" : "Tamil Nadu Digital Citizen Platform"}
                </span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/90 max-w-2xl mx-auto lg:mx-0">
                {language === "ta"
                  ? "அரசு சேவைகள், நலத்திட்டங்கள், தகுதி சரிபார்ப்பு, தேவையான ஆவணங்கள் மற்றும் அருகிலுள்ள CSC மையம் ஆன்லைன் ஸ்லாட் முன்பதிவு – இப்போது உங்கள் கையில்!"
                  : "Check scheme eligibility, verify required documents, read step-by-step guides, and book nearby CSC slots online."}
              </p>

              {/* Smart Search Bar */}
              <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto lg:mx-0 w-full pt-1">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white p-1.5 rounded-2xl shadow-xl border border-white/20 focus-within:ring-4 focus-within:ring-amber-400/30">
                  <div className="flex items-center flex-1 px-3 py-1.5 min-w-0">
                    <Search className="w-5 h-5 text-slate-400 mr-2.5 shrink-0" />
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
                          : "Search for services, schemes, or CSC slot booking..."
                      }
                      className="w-full min-w-0 text-slate-900 placeholder-slate-500 text-sm outline-none bg-transparent"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="secondary"
                    className="rounded-xl px-6 py-2.5 bg-[#0066CC] hover:bg-[#004D99] text-white font-bold shrink-0"
                  >
                    {t("searchBtn")}
                  </Button>
                </div>
                {emptySearchHint && (
                  <p className="text-xs text-amber-300 mt-1.5 font-medium text-left px-2">
                    {language === "ta"
                      ? "தேடுவதற்கு சேவையின் பெயரை உள்ளிடவும்."
                      : "Please enter a service or scheme name to search."}
                  </p>
                )}
              </form>

              {initialQuickChips && initialQuickChips.length > 0 && (
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 pt-1 text-[11px]">
                  <span className="text-blue-200/80 font-semibold">
                    {language === "ta" ? "விரைவு:" : "Popular:"}
                  </span>
                  {initialQuickChips.map((chip) => (
                    <Link
                      key={chip.href}
                      href={chip.href}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium border border-white/15 transition-colors"
                    >
                      {language === "ta" ? chip.label_ta : chip.label_en}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right Visual Card: Empowering Every Citizen */}
            <div className="lg:col-span-3 flex flex-col items-center">
              <div className="w-full max-w-xs rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md p-5 text-center space-y-3 shadow-2xl">
                <div className="w-24 h-24 mx-auto rounded-full bg-[#07152D] p-1.5 border-2 border-[#FFB800]/70 shadow-[0_0_24px_rgba(255,184,0,0.3)]">
                  <Image
                    src="/assets/icon-192x192.png"
                    alt="MAKKAL AI Mascot"
                    width={96}
                    height={96}
                    className="w-full h-full object-contain rounded-full"
                    priority
                  />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-[#FFB800]">
                    {language === "ta" ? "ஒவ்வொரு குடிமகனுக்கும் அதிகாரம்" : "Empowering Every Citizen"}
                  </div>
                  <p className="text-[11px] text-blue-100 mt-1">
                    {language === "ta"
                      ? "எந்த சேவையை தொட்டாலும் 3 உடனடி வசதிகள்: தகுதி, ஆவணங்கள் & CSC ஸ்லாட்!"
                      : "Tap any service for 3 instant actions: Eligibility, Documents & CSC Slot!"}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] font-bold">
                  <Link
                    href="/book"
                    className="px-2.5 py-2 rounded-xl bg-[#FFB800] text-[#050505] hover:bg-amber-300 transition-colors"
                  >
                    {language === "ta" ? "ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}
                  </Link>
                  <Link
                    href="/csc/login"
                    className="px-2.5 py-2 rounded-xl bg-white/15 text-white hover:bg-white/25 border border-white/20 transition-colors"
                  >
                    {language === "ta" ? "CSC மையம்" : "CSC Portal"}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating 5-Item Quick Action Pill Bar (matching mockup) */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200/90 p-2.5 sm:p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-blue-50/70 transition-all group border border-transparent hover:border-blue-200"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg} group-hover:scale-105 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate group-hover:text-[#0066CC]">
                    {language === "ta" ? item.title_ta : item.title_en}
                  </div>
                  <div className="text-[10.5px] text-slate-500 truncate">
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
