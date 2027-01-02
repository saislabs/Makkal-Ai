"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { MakkalWordmark } from "@/components/shared/MakkalWordmark";
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Info,
  Lock,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";

export const Header: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const pathname = usePathname();

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncAuthFlag = () => {
      try {
        setIsAdminLoggedIn(localStorage.getItem("makkal_ai_admin_auth") === "true");
      } catch {
        setIsAdminLoggedIn(false);
      }
    };
    syncAuthFlag();
    window.addEventListener("storage", syncAuthFlag);
    return () => window.removeEventListener("storage", syncAuthFlag);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (loginRef.current && !loginRef.current.contains(e.target as Node)) {
        setLoginMenuOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/services", label: t("services") },
    { href: "/schemes", label: t("schemes") },
    { href: "/book", label: language === "ta" ? "CSC முன்பதிவு" : "Book CSC Slot" },
    {
      href: "/assistant",
      label: language === "ta" ? "AI உதவியாளர்" : "AI Assistant",
      highlight: true,
    },
  ];

  const isActive = (path: string) => {
    if (path === "/" && pathname === "/") return true;
    if (path !== "/" && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white shadow-[0_2px_12px_rgba(11,45,85,0.06)] transition-colors">
      {/* Slim Civic Authority Top Bar (Desktop / Laptop lg+) */}
      <div className="hidden lg:block bg-[#0B2D55] text-white text-[11px] leading-normal py-2 px-3 sm:px-6 border-b border-white/10">
        <div className="max-w-[1400px] mx-auto flex items-center justify-center text-center">
          <div className="inline-flex items-center justify-center gap-2 min-w-0">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FFB800] shrink-0" aria-hidden="true" />
            <span className="font-medium text-blue-100">
              {language === "ta"
                ? "தமிழ்நாடு மக்களுக்கான தன்னாட்சி AI தகவல் தளம் • அரசு சேவைகள் & CSC ஸ்லாட் முன்பதிவு"
                : "MAKKAL AI Digital Citizen Platform • Verified Guides & Nearby CSC Slot Booking"}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-3 h-14 sm:h-16 lg:h-[68px]">
          {/* Responsive Makkal AI Wordmark */}
          <Link
            href="/"
            className="shrink-0 flex items-center group min-w-0 py-1 transition-transform duration-200 hover:scale-[1.02]"
          >
            <MakkalWordmark variant="dark" size="sm" className="sm:hidden" />
            <MakkalWordmark variant="dark" size="md" className="hidden sm:inline-flex" />
          </Link>

          {/* Desktop Navigation Links (xl+ avoids Tamil crowding on 1024px–1279px) */}
          <nav aria-label="Main navigation" className="hidden xl:flex items-center space-x-0.5 2xl:space-x-1">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`px-2.5 2xl:px-3 py-2 rounded-lg text-[12.5px] 2xl:text-[13px] font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                    active
                      ? "text-[#0066CC] bg-blue-50 font-bold"
                      : "text-slate-700 hover:text-[#07152D] hover:bg-slate-100/80"
                  } ${link.highlight && !active ? "text-[#0066CC] bg-blue-50/50" : ""}`}
                >
                  {link.highlight && (
                    <Sparkles className="w-3.5 h-3.5 text-[#D97706] fill-[#FFB800] shrink-0" aria-hidden="true" />
                  )}
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {/* More Dropdown */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                aria-expanded={moreMenuOpen}
                className="px-2.5 2xl:px-3 py-2 rounded-lg text-[12.5px] 2xl:text-[13px] font-semibold text-slate-700 hover:text-[#07152D] hover:bg-slate-100/80 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <span>{language === "ta" ? "மேலும்" : "More"}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? "rotate-180" : ""}`} />
              </button>
              {moreMenuOpen && (
                <div className="absolute left-0 mt-2 w-60 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50 animate-scale-in origin-top-left">
                  <Link
                    href="/daily-updates"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-[#0066CC] hover:bg-blue-50"
                  >
                    <Bell className="w-4 h-4 shrink-0" />
                    <span>{language === "ta" ? "தினசரி அறிவிப்புகள் (My Day)" : "Daily Updates (My Day)"}</span>
                  </Link>
                  <Link
                    href="/track"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC]"
                  >
                    <Search className="w-4 h-4 shrink-0" />
                    <span>{language === "ta" ? "முன்பதிவு நிலை அறிய" : "Track CSC Booking"}</span>
                  </Link>
                  <Link
                    href="/about"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC]"
                  >
                    <Info className="w-4 h-4 shrink-0" />
                    <span>{t("about")}</span>
                  </Link>
                  <Link
                    href="/help"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC]"
                  >
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <span>{t("help")}</span>
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Right Action: Language Switcher, Track Ticket & Portal Login Dropdown (xl+) */}
          <div className="hidden xl:flex items-center space-x-2 2xl:space-x-2.5 shrink-0">
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200 shrink-0"
            >
              <button
                type="button"
                onClick={() => setLanguage("ta")}
                aria-pressed={language === "ta"}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                  language === "ta" ? "bg-[#07152D] text-white shadow-sm" : "text-slate-700 hover:text-slate-900"
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                  language === "en" ? "bg-[#07152D] text-white shadow-sm" : "text-slate-700 hover:text-slate-900"
                }`}
              >
                EN
              </button>
            </div>

            <Link
              href="/track"
              title={language === "ta" ? "டிக்கெட் நிலை & நேரடி வரிசை" : "Track Ticket & Queue Status"}
              aria-label={language === "ta" ? "டிக்கெட் நிலை அறிய" : "Track Ticket"}
              className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#0066CC] transition-colors inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <Ticket className="w-4 h-4 text-[#0066CC]" />
              <span>{language === "ta" ? "டிக்கெட்" : "Track"}</span>
            </Link>

            {/* Unique CSC & Admin Governance Portal Hub */}
            <div ref={loginRef} className="relative">
              <button
                type="button"
                onClick={() => setLoginMenuOpen((v) => !v)}
                aria-expanded={loginMenuOpen}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 shadow-sm border transition-all active:scale-95 ${
                  loginMenuOpen
                    ? "bg-[#07152D] border-[#07152D] text-white"
                    : "bg-gradient-to-r from-[#0B2D55] to-[#00529B] hover:from-[#07152D] hover:to-[#004488] border-[#00529B]/40 text-white"
                }`}
              >
                <span className="relative flex items-center justify-center">
                  <Lock className="w-3.5 h-3.5 text-[#FFB800]" />
                  {isAdminLoggedIn && (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0B2D55] absolute -top-1 -right-1"
                    />
                  )}
                </span>
                <span>{language === "ta" ? "போர்டல் உள்நுழைவு" : "Login / Portal"}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-blue-200 transition-transform duration-200 ${
                    loginMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {loginMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-[350px] bg-white rounded-2xl border border-slate-200 shadow-[0_20px_50px_rgba(7,21,45,0.18)] overflow-hidden z-50 animate-scale-in origin-top-right">
                  {/* Top Navy Authority Header */}
                  <div className="bg-gradient-to-r from-[#07152D] to-[#0B2D55] text-white px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFB800]">
                        {language === "ta" ? "MAKKAL AI கூட்டாளர் & நிர்வாகம்" : "MAKKAL AI PORTAL ACCESS"}
                      </div>
                      <div className="text-[11px] text-blue-100/90 mt-0.5">
                        {language === "ta"
                          ? "₹0 கட்டணம் • சரிபார்க்கப்பட்ட உள்நுழைவு"
                          : "₹0 Platform Fee • Verified Role Consoles"}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-extrabold shrink-0">
                      LIVE
                    </span>
                  </div>

                  {/* Two Distinct Role Cards */}
                  <div className="p-3 space-y-2.5 bg-[#F8FAFC]">
                    {/* Role 1: CSC Partner Console + Register CTA */}
                    <div className="rounded-xl bg-white border border-amber-200/90 p-3 shadow-2xs hover:border-amber-400 transition-colors space-y-2.5">
                      <Link
                        href="/csc/login"
                        onClick={() => setLoginMenuOpen(false)}
                        className="flex items-start gap-3 group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 group-hover:bg-amber-100 transition-colors">
                          <Building2 className="w-5 h-5 text-amber-700" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#07152D] group-hover:text-[#00529B]">
                              {language === "ta" ? "CSC மையம் உள்நுழைவு" : "CSC Center Login"}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[9.5px] font-extrabold">
                              {language === "ta" ? "₹0 இலவசம்" : "FREE PARTNER"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {language === "ta"
                              ? "ஆன்லைன் ஸ்லாட் ஒப்புதல், நேரடி வரிசை & ரசீது"
                              : "Approve citizen slots, manage walk-ins & counters"}
                          </p>
                        </div>
                      </Link>
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">
                          {language === "ta" ? "புதிய CSC மையமா?" : "New CSC Centre?"}
                        </span>
                        <Link
                          href="/csc/register"
                          onClick={() => setLoginMenuOpen(false)}
                          className="font-extrabold text-[#0066CC] hover:text-[#07152D] inline-flex items-center gap-1"
                        >
                          <span>{language === "ta" ? "இலவசப் பதிவு செய்" : "Register Free"}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>

                    {/* Role 2: Admin Governance Console */}
                    <Link
                      href={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
                      onClick={() => setLoginMenuOpen(false)}
                      className="flex items-start gap-3 rounded-xl bg-white border border-slate-200 hover:border-[#00529B] p-3 shadow-2xs transition-colors group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] border border-blue-200 flex items-center justify-center shrink-0 group-hover:bg-blue-100 transition-colors">
                        <ShieldCheck className="w-5 h-5 text-[#00529B]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#07152D] group-hover:text-[#00529B]">
                            {isAdminLoggedIn
                              ? t("adminDashboard")
                              : language === "ta"
                              ? "நிர்வாகி உள்நுழைவு (Admin)"
                              : "Admin Governance Login"}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              isAdminLoggedIn
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {isAdminLoggedIn
                              ? language === "ta"
                                ? "செயலில்"
                                : "ACTIVE"
                              : "ADMIN"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          {language === "ta"
                            ? "CSC ஒப்புதல், சேவைகள், திட்டங்கள் & தினசரி செய்திகள்"
                            : "Approve CSCs, publish services, schemes & daily updates"}
                        </p>
                      </div>
                    </Link>
                  </div>

                  {/* Citizen Reassurance Bottom Bar (No Citizen Login Needed!) */}
                  <div className="bg-emerald-50/90 border-t border-emerald-200/80 px-4 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        {language === "ta"
                          ? "மக்களுக்கு Login தேவையில்லை"
                          : "Citizens: No Login Needed"}
                      </span>
                    </span>
                    <Link
                      href="/track"
                      onClick={() => setLoginMenuOpen(false)}
                      className="font-extrabold text-[#00529B] hover:underline whitespace-nowrap inline-flex items-center gap-1"
                    >
                      <span>{language === "ta" ? "டிக்கெட் நிலை" : "Track Ticket"}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile & Tablet (< xl) Controls */}
          <div className="flex items-center space-x-2 xl:hidden shrink-0">
            {/* Compact Book Slot CTA only on 1024px–1279px laptops (mobile/tablet uses bottom sticky bar) */}
            <Link
              href="/book"
              className="hidden lg:inline-flex min-h-[40px] px-3.5 py-2 text-xs font-extrabold rounded-xl bg-[#FFB800] hover:bg-[#eab308] text-[#07152D] whitespace-nowrap items-center"
            >
              {language === "ta" ? "ஸ்லாட் புக்" : "Book Slot"}
            </Link>
            {/* App-style தமிழ் | EN segmented pill on mobile & tablet */}
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200 shrink-0"
            >
              <button
                type="button"
                onClick={() => setLanguage("ta")}
                aria-pressed={language === "ta"}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                  language === "ta" ? "bg-[#07152D] text-white shadow-sm" : "text-slate-700"
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                  language === "en" ? "bg-[#07152D] text-white shadow-sm" : "text-slate-700"
                }`}
              >
                EN
              </button>
            </div>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-10 h-10 rounded-xl text-slate-700 hover:bg-slate-100 flex items-center justify-center shrink-0"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-drawer-nav"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-drawer-nav"
          className="xl:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-24 lg:pb-6 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto animate-slide-down"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1.5">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between active:scale-[0.99] transition-all ${
                    active ? "bg-blue-50 text-secondary font-bold" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{link.label}</span>
                  {link.highlight && (
                    <Sparkles className="w-4 h-4 text-[#D97706] fill-[#FFB800]" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
            <Link
              href="/daily-updates"
              onClick={() => setMobileMenuOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#0066CC] hover:bg-blue-50"
            >
              {language === "ta" ? "தினசரி அறிவிப்புகள் (My Day)" : "Daily Updates (My Day)"}
            </Link>
            <Link
              href="/track"
              onClick={() => setMobileMenuOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {language === "ta" ? "முன்பதிவு நிலை அறிய" : "Track Booking Status"}
            </Link>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 px-2 pt-2 text-xs font-semibold text-slate-600">
              <Link href="/csc-centres" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {language === "ta" ? "CSC மையங்கள்" : "CSC Centres"}
              </Link>
              <Link href="/districts" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {language === "ta" ? "மாவட்டங்கள்" : "Districts"}
              </Link>
              <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {t("about")}
              </Link>
              <Link href="/help" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {t("help")}
              </Link>
              <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {language === "ta" ? "தொடர்புக்கு" : "Contact"}
              </Link>
              <Link href="/privacy" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {t("privacyPolicy")}
              </Link>
            </div>

            <div className="pt-3 border-t border-slate-200 mt-3 space-y-2.5">
              <div className="flex items-center justify-between px-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <span>{language === "ta" ? "போர்டல் உள்நுழைவு" : "Partner & Admin Portals"}</span>
                <span className="text-emerald-700 font-bold normal-case">
                  {language === "ta" ? "மக்களுக்கு Login தேவையில்லை" : "No Citizen Login Needed"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                  <Link
                    href="/csc/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-950"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-amber-700" />
                      <span>{language === "ta" ? "CSC மையம் உள்நுழைவு" : "CSC Center Login"}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/csc/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block text-[11px] font-bold text-[#0066CC] hover:underline"
                  >
                    {language === "ta" ? "+ புதிய CSC மையம் பதிவு (₹0)" : "+ Register New CSC Centre (Free)"}
                  </Link>
                </div>

                <Link
                  href={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-blue-200 bg-[#EAF3FF]/70 p-3 flex items-center justify-between gap-2 text-xs font-extrabold text-[#07152D]"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00529B]" />
                    <span>{isAdminLoggedIn ? t("adminDashboard") : language === "ta" ? "நிர்வாகி (Admin)" : "Admin Portal"}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00529B]" />
                </Link>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
