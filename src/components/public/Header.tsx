"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { buttonVariants } from "@/components/ui/Button";
import {
  Bell,
  Building2,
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
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-sm transition-all">
      {/* Top Civic Banner */}
      <div className="bg-[#07152D] text-white text-[11px] sm:text-xs py-1.5 px-3 sm:px-4 text-center font-medium tracking-wide flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FFB800] shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-words">
          {language === "ta"
            ? "தமிழ்நாடு மக்களுக்கான தன்னாட்சி AI தகவல் தளம் • அரசு சேவைகள் & CSC ஸ்லாட் முன்பதிவு"
            : "MAKKAL AI Digital Citizen Platform • Verified Guides & Nearby CSC Slot Booking"}
        </span>
      </div>

      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16 sm:h-[68px]">
          {/* Logo & Clean Brand Identity */}
          <Link href="/" className="shrink-0 flex items-center space-x-2.5 group min-w-0">
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
              <Image
                src="/assets/icon-192x192.png"
                alt="MAKKAL AI – Tamil Nadu Public Service AI Assistant Logo"
                width={44}
                height={44}
                className="w-full h-full object-contain rounded-full drop-shadow-[0_2px_8px_rgba(7,21,45,0.22)]"
                priority
              />
            </div>

            <div className="flex flex-col min-w-0 justify-center">
              <span className="font-extrabold text-base sm:text-xl tracking-tight text-[#07152D] whitespace-nowrap leading-none">
                MAKKAL <span className="text-[#0066CC]">AI</span>
              </span>
              <span className="text-[10.5px] font-medium text-slate-500 tracking-tight whitespace-nowrap hidden lg:block mt-0.5">
                {language === "ta"
                  ? "கண்டறியுங்கள். புரிந்துகொள்ளுங்கள். அணுகுங்கள்."
                  : "Discover. Understand. Access."}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Main navigation" className="hidden xl:flex items-center space-x-1">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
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
                className="px-3 py-1.5 rounded-lg text-[13px] font-semibold text-slate-700 hover:text-[#07152D] hover:bg-slate-100/80 inline-flex items-center gap-1 transition-colors"
              >
                <span>{language === "ta" ? "மேலும்" : "More"}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? "rotate-180" : ""}`} />
              </button>
              {moreMenuOpen && (
                <div className="absolute left-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50">
                  <Link
                    href="/daily-updates"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-[#0066CC] hover:bg-blue-50"
                  >
                    <Bell className="w-4 h-4" />
                    <span>{language === "ta" ? "தினசரி அறிவிப்புகள் (My Day)" : "Daily Updates (My Day)"}</span>
                  </Link>
                  <Link
                    href="/track"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC]"
                  >
                    <Search className="w-4 h-4" />
                    <span>{language === "ta" ? "முன்பதிவு நிலை அறிய" : "Track CSC Booking"}</span>
                  </Link>
                  <Link
                    href="/about"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC]"
                  >
                    <Info className="w-4 h-4" />
                    <span>{t("about")}</span>
                  </Link>
                  <Link
                    href="/help"
                    onClick={() => setMoreMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC]"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>{t("help")}</span>
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Right Action: Language Switcher, Track Ticket & Portal Login Dropdown */}
          <div className="hidden xl:flex items-center space-x-2.5 shrink-0">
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

            {/* CSC & Admin Login Dropdown */}
            <div ref={loginRef} className="relative">
              <button
                type="button"
                onClick={() => setLoginMenuOpen((v) => !v)}
                aria-expanded={loginMenuOpen}
                className="px-3.5 py-2 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-[#FFB800]" />
                <span>{language === "ta" ? "உள்நுழைவு" : "Login"}</span>
                <ChevronDown className={`w-3.5 h-3.5 opacity-80 transition-transform ${loginMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {loginMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-50 space-y-1">
                  <Link
                    href="/csc/login"
                    onClick={() => setLoginMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-amber-50 text-xs font-bold text-slate-900"
                  >
                    <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <div>{language === "ta" ? "CSC மையம் உள்நுழைவு" : "CSC Center Login"}</div>
                      <div className="text-[10px] font-medium text-slate-500">
                        {language === "ta"
                          ? "ஆன்லைன் & நேரடி வரிசை ஒப்புதல்"
                          : "Approve slots, online queue & walk-ins"}
                      </div>
                    </div>
                  </Link>
                  <Link
                    href="/csc/register"
                    onClick={() => setLoginMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-blue-50 text-xs font-semibold text-[#0066CC]"
                  >
                    <Sparkles className="w-4 h-4 text-[#0066CC] shrink-0" />
                    <div>
                      <div>{language === "ta" ? "புதிய CSC மையம் பதிவு" : "Register New CSC Center"}</div>
                    </div>
                  </Link>
                  <Link
                    href={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
                    onClick={() => setLoginMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 text-xs font-bold text-slate-900 border-t border-slate-100"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div>
                        {isAdminLoggedIn
                          ? t("adminDashboard")
                          : language === "ta"
                          ? "நிர்வாகி உள்நுழைவு (Admin)"
                          : "Admin Login"}
                      </div>
                      <div className="text-[10px] font-medium text-slate-500">
                        {language === "ta"
                          ? "CSC ஒப்புதல் & நேரடி கண்காணிப்பு"
                          : "Approve CSCs & monitor wait queue"}
                      </div>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile & Tablet (< xl) Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 xl:hidden shrink-0">
            <Link
              href="/book"
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-[#FFB800] text-[#050505] whitespace-nowrap"
            >
              {language === "ta" ? "ஸ்லாட் புக்" : "Book Slot"}
            </Link>
            <button
              type="button"
              onClick={() => setLanguage(language === "ta" ? "en" : "ta")}
              aria-label={language === "ta" ? "Switch language to English" : "Switch language to Tamil"}
              className="px-2 sm:px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-slate-50 text-slate-800 whitespace-nowrap"
            >
              {language === "ta" ? "EN" : "தமிழ்"}
            </button>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-drawer-nav"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-drawer-nav"
          className="xl:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 shadow-lg"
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
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between ${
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
            <div className="grid grid-cols-2 gap-2 px-2 pt-1 text-xs font-semibold text-slate-600">
              <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {t("about")}
              </Link>
              <Link href="/help" onClick={() => setMobileMenuOpen(false)} className="px-2 py-2 rounded-lg hover:bg-slate-50">
                {t("help")}
              </Link>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link
                href="/csc/login"
                onClick={() => setMobileMenuOpen(false)}
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full flex items-center justify-center space-x-2 border-amber-300 bg-amber-50 text-amber-900",
                })}
              >
                <Building2 className="w-4 h-4" />
                <span>{language === "ta" ? "CSC மையம்" : "CSC Partner Panel"}</span>
              </Link>
              <Link
                href={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
                onClick={() => setMobileMenuOpen(false)}
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full flex items-center justify-center space-x-2",
                })}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isAdminLoggedIn ? t("adminDashboard") : t("login")}</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
