"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { buttonVariants } from "@/components/ui/Button";
import { Menu, X, Lock, Sparkles, ShieldCheck } from "lucide-react";

export const Header: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const pathname = usePathname();

  const menuBtnRef = React.useRef<HTMLButtonElement>(null);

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
    {
      href: "/assistant",
      label: language === "ta" ? "AI உதவியாளர்" : "AI Assistant",
      highlight: true,
    },
    { href: "/about", label: t("about") },
    { href: "/help", label: t("help") },
  ];

  const isActive = (path: string) => {
    if (path === "/" && pathname === "/") return true;
    if (path !== "/" && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-sm transition-all">
      {/* Independent Civic Platform Banner */}
      <div className="bg-[#07152D] text-white text-[11px] sm:text-xs py-1.5 px-3 sm:px-4 text-center font-medium tracking-wide flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <span className="inline-block w-2 h-2 rounded-full bg-[#FFB800] shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-words">
          {language === "ta"
            ? "தமிழ்நாடு மக்களுக்கான தன்னாட்சி AI தகவல் தளம் • அரசு சேவைகளுக்கான நம்பகமான வழிகாட்டி"
            : "Independent Civic AI Platform for Tamil Nadu Citizens • Verified Public Service Guide"}
        </span>
      </div>

      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-20">
          {/* Logo & Brand Identity */}
          <Link href="/" className="shrink-0 flex items-center space-x-2.5 group min-w-0">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
              <Image
                src="/assets/icon-192x192.png"
                alt="MAKKAL AI – Tamil Nadu Public Service AI Assistant Logo"
                width={48}
                height={48}
                className="w-full h-full object-contain rounded-full drop-shadow-[0_2px_8px_rgba(7,21,45,0.25)]"
                priority
              />
            </div>

            <div className="flex flex-col min-w-0 justify-center">
              <div className="flex items-center space-x-1.5 leading-none">
                <span className="font-extrabold text-base sm:text-xl tracking-tight text-[#07152D] whitespace-nowrap">
                  MAKKAL <span className="text-[#0066CC]">AI</span>
                </span>
                <span className="hidden 2xl:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
                  {language === "ta" ? "பொது சேவை" : "Civic AI"}
                </span>
              </div>
              <span className="text-[10.5px] font-medium text-slate-600 tracking-tight whitespace-nowrap hidden 2xl:block mt-0.5">
                {language === "ta"
                  ? "தமிழ்நாடு அரசு சேவைகளுக்கான AI வழிகாட்டி"
                  : "Tamil Nadu Public Service AI Assistant"}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links (xl+ to avoid 1024px-1279px crowding with Tamil labels) */}
          <nav aria-label="Main navigation" className="hidden xl:flex items-center space-x-0.5 2xl:space-x-1">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`px-2 2xl:px-3 py-1.5 rounded-lg text-[12px] 2xl:text-[13px] font-semibold whitespace-nowrap transition-all flex items-center space-x-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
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
          </nav>

          {/* Right Action: Language Switcher & Admin Login (Desktop xl+) */}
          <div className="hidden xl:flex items-center space-x-2 shrink-0">
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200 shrink-0"
            >
              <button
                type="button"
                onClick={() => setLanguage("ta")}
                aria-pressed={language === "ta"}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                  language === "ta"
                    ? "bg-[#07152D] text-white shadow-sm"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                  language === "en"
                    ? "bg-[#07152D] text-white shadow-sm"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                English
              </button>
            </div>

            <Link
              href={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: isAdminLoggedIn
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:border-emerald-400 flex items-center space-x-1 font-semibold shadow-sm whitespace-nowrap px-2.5 h-8 text-xs shrink-0"
                  : "border-slate-300 text-slate-700 hover:text-[#07152D] hover:border-[#07152D] flex items-center space-x-1 font-medium shadow-sm whitespace-nowrap px-2.5 h-8 text-xs shrink-0",
              })}
            >
              {isAdminLoggedIn ? (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="w-3 h-3 text-slate-600 shrink-0" aria-hidden="true" />
              )}
              <span>{isAdminLoggedIn ? t("adminDashboard") : t("login")}</span>
            </Link>
          </div>

          {/* Mobile & Tablet (< xl) Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 xl:hidden shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === "ta" ? "en" : "ta")}
              aria-label={language === "ta" ? "Switch language to English" : "Switch language to Tamil"}
              className="px-2 sm:px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-slate-50 text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary whitespace-nowrap"
            >
              {language === "ta" ? "English" : "தமிழ்"}
            </button>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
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
          <div className="flex items-center space-x-2.5 pb-3 mb-2 border-b border-slate-100">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0">
              <Image
                src="/assets/icon-192x192.png"
                alt="MAKKAL AI"
                width={36}
                height={36}
                className="w-full h-full object-contain rounded-full drop-shadow-[0_2px_6px_rgba(7,21,45,0.2)]"
              />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold text-[#07152D]">
                MAKKAL <span className="text-[#0066CC]">AI</span>
              </div>
              <div className="text-[10px] font-medium text-slate-600">
                {language === "ta" ? "அறிந்து கொள்ளுங்கள். புரிந்து கொள்ளுங்கள். அணுகுங்கள்." : "Discover. Understand. Access."}
              </div>
            </div>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col space-y-2">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-3 rounded-xl text-base font-semibold flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                    active
                      ? "bg-blue-50 text-secondary"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{link.label}</span>
                  {link.highlight && (
                    <Sparkles className="w-4 h-4 text-[#D97706] fill-[#FFB800]" aria-hidden="true" />
                  )}
                </Link>
              );
            })}

            <div className="pt-4 border-t border-slate-100 mt-2">
              <Link
                href={isAdminLoggedIn ? "/admin/dashboard" : "/admin/login"}
                onClick={() => setMobileMenuOpen(false)}
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full flex items-center justify-center space-x-2",
                })}
              >
                {isAdminLoggedIn ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isAdminLoggedIn ? t("adminDashboard") : t("login")}</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
