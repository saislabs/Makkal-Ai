"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { CscSlotBookingWidget } from "@/components/shared/CscSlotBookingWidget";
import { useLanguage } from "@/context/LanguageContext";
import type { PublicCscCenter } from "@/types/csc";
import type { GovernmentService } from "@/types/service";
import { ArrowLeft, CalendarCheck2, CheckCircle2, Clock, Home, Sparkles } from "lucide-react";

interface BookCscSlotClientProps {
  initialCenters?: PublicCscCenter[];
  initialServices?: GovernmentService[];
  initialSelectedService?: GovernmentService;
  initialDistrict?: string;
  initialCenterId?: string;
}

export function BookCscSlotClient({
  initialCenters,
  initialServices,
  initialSelectedService,
  initialDistrict,
  initialCenterId,
}: BookCscSlotClientProps) {
  const { language } = useLanguage();
  const router = useRouter();
  const isTa = language === "ta";

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA]">
      <Header />

      {/* Mobile & Tablet (< lg) Compact App Navigation Bar */}
      <div className="lg:hidden bg-[#0B2D55] text-white px-4 py-3.5 border-b border-white/10 shadow-sm">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            aria-label={isTa ? "பின்செல்" : "Go back"}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="text-center min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
              {isTa ? "CSC ஸ்லாட் முன்பதிவு" : "Slot Booking"}
            </h1>
          </div>

          <Link
            href="/"
            aria-label={isTa ? "முகப்பு" : "Home"}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
          >
            <Home className="w-5 h-5" />
          </Link>
        </div>
      </div>

      {/* Desktop / Laptop (lg+) Brand Hero Header */}
      <section className="hidden lg:block bg-[#0B2D55] text-white py-9 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#FFB800] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isTa
                  ? "MAKKAL AI • ஸ்மார்ட் CSC முன்பதிவு"
                  : "MAKKAL AI • Smart CSC Appointment Booking"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {isTa
                ? "அருகிலுள்ள CSC மையம் — ஆன்லைன் ஸ்லாட் முன்பதிவு"
                : "Book Verified CSC Centre Appointment"}
            </h1>
            <p className="text-sm text-blue-100/90">
              {isTa
                ? "சேவை, அருகிலுள்ள CSC மையம், தேதி மற்றும் கவுண்டர் இருக்கையைத் தேர்ந்தெடுத்து 5 நிமிட இருக்கை லாக் உடன் உடனே முன்பதிவு செய்யுங்கள்."
                : "Select your service, compare verified CSC centres, hold an available desk for 5 minutes, and receive your QR confirmation pass."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/track-booking"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              <Clock className="w-4 h-4 text-[#FFB800]" />
              <span>{isTa ? "முன்பதிவு நிலை அறிய" : "Track My Booking"}</span>
            </Link>
            <Link
              href="/csc/login"
              className="px-4 py-2.5 rounded-xl bg-[#008CFF] hover:bg-[#1267C5] text-white text-xs font-extrabold inline-flex items-center gap-2 transition-colors"
            >
              <CalendarCheck2 className="w-4 h-4" />
              <span>{isTa ? "CSC மையம் உள்நுழைவு" : "CSC Partner Portal"}</span>
            </Link>
          </div>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-4 sm:py-6 lg:py-9">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4 lg:space-y-5">
          <div className="hidden lg:grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#172B4D]">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0" />
              <span>
                <strong>1.</strong>{" "}
                {isTa ? "Admin சரிபார்த்த CSC மையங்கள் மட்டும்" : "Admin-Verified CSC Centres Only"}
              </span>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#1267C5] shrink-0" />
              <span>
                <strong>2.</strong>{" "}
                {isTa ? "5 நிமிட இருக்கை லாக் (இலவசம் ₹0)" : "5-Minute Server Hold • Free Booking (₹0)"}
              </span>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#E8A317] shrink-0" />
              <span>
                <strong>3.</strong>{" "}
                {isTa ? "QR பாஸ் & நேரடி வரிசை கண்காணிப்பு" : "QR Pass & Live Queue Tracking"}
              </span>
            </div>
          </div>

          <CscSlotBookingWidget
            initialService={initialSelectedService}
            initialCenters={initialCenters}
            initialServices={initialServices}
            initialDistrict={initialDistrict}
            initialCenterId={initialCenterId}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
