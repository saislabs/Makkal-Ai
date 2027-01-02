"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import {
  Bot,
  CalendarCheck2,
  Home,
  LayoutGrid,
  Ticket,
} from "lucide-react";

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname() || "/";
  const { language } = useLanguage();
  const isTa = language === "ta";

  // Hide on Admin, CSC Partner Portals, and standalone /book (which renders its own sticky booking bar)
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/csc") ||
    pathname === "/book" ||
    pathname.startsWith("/book/")
  ) {
    return null;
  }

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" || pathname === "/ta" || pathname === "/en";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label={isTa ? "மொபைல் வழிசெலுத்தல்" : "Mobile bottom navigation"}
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-6px_24px_rgba(11,45,85,0.10)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-xl mx-auto px-2 h-16 grid grid-cols-5 items-center">
        {/* 1. Home */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold active:scale-95 transition-all duration-150 ${
            isActive("/") ? "text-[#0066CC]" : "text-slate-500 hover:text-[#0B2D55]"
          }`}
        >
          <Home className={`w-5 h-5 ${isActive("/") ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
          <span>{isTa ? "முகப்பு" : "Home"}</span>
        </Link>

        {/* 2. Services */}
        <Link
          href="/services"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold active:scale-95 transition-all duration-150 ${
            isActive("/services") ? "text-[#0066CC]" : "text-slate-500 hover:text-[#0B2D55]"
          }`}
        >
          <LayoutGrid className={`w-5 h-5 ${isActive("/services") ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
          <span>{isTa ? "சேவைகள்" : "Services"}</span>
        </Link>

        {/* 3. Center Elevated Booking Action */}
        <Link
          href="/book"
          className="flex flex-col items-center justify-center -mt-5 group"
        >
          <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0066CC] to-[#0B2D55] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(0,102,204,0.38)] ring-4 ring-white group-active:scale-95 transition-transform duration-150">
            <CalendarCheck2 className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-extrabold text-[#0066CC] mt-1">
            {isTa ? "முன்பதிவு" : "Booking"}
          </span>
        </Link>

        {/* 4. Track */}
        <Link
          href="/track"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold active:scale-95 transition-all duration-150 ${
            isActive("/track") ? "text-[#0066CC]" : "text-slate-500 hover:text-[#0B2D55]"
          }`}
        >
          <Ticket className={`w-5 h-5 ${isActive("/track") ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
          <span>{isTa ? "டிக்கெட்" : "Track"}</span>
        </Link>

        {/* 5. Ask AI */}
        <Link
          href="/assistant"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold active:scale-95 transition-all duration-150 ${
            isActive("/assistant") ? "text-[#0066CC]" : "text-slate-500 hover:text-[#0B2D55]"
          }`}
        >
          <Bot className={`w-5 h-5 ${isActive("/assistant") ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
          <span>{isTa ? "AI உதவி" : "Ask AI"}</span>
        </Link>
      </div>
    </nav>
  );
};
