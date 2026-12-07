"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { Search, Sparkles, ArrowRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/Button";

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
  const hasInitialChips = Array.isArray(initialQuickChips);
  const [quickChips, setQuickChips] = useState<HeroQuickChip[]>(
    hasInitialChips ? initialQuickChips : []
  );
  const inputRef = React.useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (hasInitialChips) return undefined;
    let active = true;
    fetch("/api/public/suggestions")
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json?.success || !Array.isArray(json.data)) return;
        const serviceItems = json.data
          .filter((item: { kind?: string; slug?: string }) => item?.kind === "service" && item?.slug)
          .slice(0, 4);
        const remaining = Math.max(1, 5 - serviceItems.length);
        const schemeItems = json.data
          .filter((item: { kind?: string; slug?: string }) => item?.kind === "scheme" && item?.slug)
          .slice(0, remaining);
        const combined: HeroQuickChip[] = [...serviceItems, ...schemeItems]
          .slice(0, 5)
          .map((item: { title_ta?: string; title_en?: string; slug: string; kind: "service" | "scheme" }) => ({
            label_ta: String(item.title_ta || item.title_en || ""),
            label_en: String(item.title_en || item.title_ta || ""),
            href: item.kind === "scheme" ? `/schemes/${item.slug}` : `/services/${item.slug}`,
            kind: item.kind,
          }));
        setQuickChips(combined);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hasInitialChips]);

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

  const searchPlaceholder =
    quickChips.length > 0
      ? language === "ta"
        ? `எ.கா. ${quickChips[0].label_ta} எப்படி பெறுவது?`
        : `e.g. How to apply for ${quickChips[0].label_en}?`
      : language === "ta"
      ? "அரசு சேவைகள் அல்லது திட்டங்களைத் தேடுங்கள்..."
      : "Search government services or schemes...";

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#050505] via-[#07152D] to-[#102A56] text-white py-12 md:py-16 lg:py-20">
      {/* Background Subtle Motif & Grid Glow */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FFB800_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#008CFF]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-[#FFB800]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Headlines, Search, and CTAs */}
          <div className="lg:col-span-7 flex flex-col space-y-6 text-center lg:text-left min-w-0">
            {/* Tagline Badge */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30 backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5 fill-amber-300 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{t("tagline")}</span>
              </span>
              <span className="text-xs text-blue-200/90 font-medium">
                • {language === "ta" ? "100% சரிபார்க்கப்பட்ட வழிகாட்டுதல்" : "100% Verified Guidance"}
              </span>
            </div>

            {/* Tamil Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight text-white">
              {language === "ta" ? (
                <>
                  அரசு சேவைகள் இப்போது <br className="hidden sm:inline" />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-400">
                    உங்கள் கையில்!
                  </span>
                </>
              ) : (
                <>
                  Government Services Now <br className="hidden sm:inline" />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-400">
                    In Your Hands!
                  </span>
                </>
              )}
            </h1>

            {/* English Tagline / Subtitle */}
            <p className="text-lg sm:text-xl font-medium text-blue-100/90 leading-relaxed max-w-2xl mx-auto lg:mx-0">
              {t("heroDescription")}
            </p>

            {/* Smart Search Bar Form */}
            <form
              onSubmit={handleSearch}
              className="relative max-w-2xl mx-auto lg:mx-0 w-full mt-2"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white p-1.5 sm:p-2 rounded-2xl shadow-xl border border-white/20 transition-all focus-within:ring-4 focus-within:ring-amber-400/30">
                <div className="flex items-center flex-1 px-3 py-2 min-w-0">
                  <Search className="w-5 h-5 text-slate-500 mr-3 shrink-0" aria-hidden="true" />
                  <label htmlFor="hero-search-input" className="sr-only">
                    {searchPlaceholder}
                  </label>
                  <input
                    ref={inputRef}
                    id="hero-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (emptySearchHint) setEmptySearchHint(false);
                    }}
                    aria-describedby={emptySearchHint ? "hero-search-hint" : undefined}
                    placeholder={searchPlaceholder}
                    className="w-full min-w-0 text-slate-900 placeholder-slate-500 text-sm sm:text-base outline-none bg-transparent"
                  />
                </div>
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  className="mt-2 sm:mt-0 rounded-xl px-7 bg-secondary hover:bg-secondary-dark text-white font-bold flex items-center justify-center space-x-2 shrink-0 shadow-md"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>{t("searchBtn")}</span>
                </Button>
              </div>
              {emptySearchHint && (
                <p id="hero-search-hint" role="status" className="text-xs text-amber-300 mt-2 font-medium text-left px-2">
                  {language === "ta"
                    ? "தேடுவதற்கு சேவை அல்லது திட்டத்தின் பெயரை உள்ளிடவும்."
                    : "Please enter a service or scheme name to search."}
                </p>
              )}
            </form>

            {/* Quick search chips — strictly Admin-verified & published items */}
            {quickChips.length > 0 && (
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1 text-xs">
                <span className="text-blue-200/80 font-medium">
                  {language === "ta" ? "விரைவுத் தேடல்:" : "Popular Searches:"}
                </span>
                {quickChips.map((chip) => (
                  <Link
                    key={chip.href}
                    href={chip.href}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium border border-white/15 backdrop-blur-sm transition-colors flex items-center space-x-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <span>{language === "ta" ? chip.label_ta : chip.label_en}</span>
                  </Link>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <Link
                href="/assistant"
                className={buttonVariants({
                  variant: "accent",
                  size: "lg",
                  className: "rounded-xl px-6 font-bold shadow-lg flex items-center space-x-2",
                })}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{t("askAIBtn")}</span>
              </Link>
              <Link
                href="/services"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className:
                    "rounded-xl px-6 bg-white/10 border-white/30 text-white hover:bg-white/20 font-semibold",
                })}
              >
                <span>{t("services")}</span>
                <ArrowRight className="w-4 h-4 ml-1.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Column: Official Circular MAKKAL AI Emblem */}
          <div className="lg:col-span-5 flex justify-center relative">
            <div className="relative w-64 sm:w-80 lg:w-full lg:max-w-[440px] aspect-square flex items-center justify-center">
              {/* Outer ambient glow halo */}
              <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-[#008CFF]/35 via-transparent to-[#FFB800]/30 blur-2xl pointer-events-none" />
              <div className="relative w-full h-full rounded-full flex items-center justify-center drop-shadow-[0_0_40px_rgba(0,140,255,0.45)]">
                <Image
                  src="/assets/icon-512x512.png"
                  alt="MAKKAL AI – Tamil Nadu Public Service AI Assistant"
                  width={440}
                  height={440}
                  className="w-full h-full object-contain rounded-full"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
