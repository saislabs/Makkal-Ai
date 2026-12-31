"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { AIChatInterface } from "@/components/chat/AIChatInterface";
import { Bell, CalendarCheck2, FileCheck2, ShieldCheck, Sparkles } from "lucide-react";

function AssistantChatWithQuery() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  return <AIChatInterface initialQuery={query} />;
}

export default function AssistantPage() {
  const { language } = useLanguage();
  const isTa = language === "ta";

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <Header />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 uppercase tracking-wider flex items-center gap-1.5">
              <Link href="/" className="hover:text-white">
                {isTa ? "முகப்பு" : "Home"}
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-amber-300">
                {isTa ? "AI உதவியாளர்" : "AI Assistant"}
              </span>
            </nav>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight break-words flex items-center gap-2.5">
              <Sparkles className="w-7 h-7 text-[#FFB800] shrink-0" />
              <span>
                {isTa ? "மக்கள் AI – பொது சேவை வழிகாட்டி" : "MAKKAL AI – Public Service Assistant"}
              </span>
            </h1>
            <p className="text-blue-100/90 text-sm sm:text-base">
              {isTa
                ? "தமிழ்நாடு அரசு சேவைகள், சான்றிதழ்கள், நலத்திட்டங்கள் மற்றும் தேவையான ஆவணங்கள் குறித்து தமிழ் அல்லது ஆங்கிலத்தில் உடனடி வழிகாட்டுதல் பெறுங்கள்."
                : "Ask questions in Tamil or English to get verified eligibility rules, required documents, statutory fees, and official portal links."}
            </p>
          </div>

          <div className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 text-xs font-bold shrink-0 self-start lg:self-auto">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              {isTa ? "தனியுரிமை பாதுகாப்பு • தரவு சேமிக்கப்படாது" : "Zero Data Stored • Private Session"}
            </span>
          </div>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-8 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Embedded Chat Interface Card */}
          <Suspense
            fallback={
              <div className="h-[520px] rounded-3xl bg-white border border-slate-200 shadow-sm p-6 animate-pulse" />
            }
          >
            <AssistantChatWithQuery />
          </Suspense>

          {/* Helpful Cross-Navigation Shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/services"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#0066CC] shadow-sm flex items-start gap-3 transition-all"
            >
              <FileCheck2 className="w-5 h-5 text-[#0066CC] shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900">
                  {isTa ? "சேவைகள் & ஆவணப் பட்டியல்" : "Browse Services & Checklists"}
                </div>
                <p className="text-slate-600 mt-0.5">
                  {isTa
                    ? "ஒரே கிளிக்கில் தகுதி & ஆவணங்களைச் சரிபார்க்க"
                    : "Explore interactive eligibility checks & document checklists"}
                </p>
              </div>
            </Link>
            <Link
              href="/book"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-amber-400 shadow-sm flex items-start gap-3 transition-all"
            >
              <CalendarCheck2 className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900">
                  {isTa ? "CSC ஆன்லைன் ஸ்லாட் முன்பதிவு" : "Book Nearby CSC Online Slot"}
                </div>
                <p className="text-slate-600 mt-0.5">
                  {isTa
                    ? "5 நிமிட இருக்கை லாக் மூலம் நேரம் பதிவு செய்க"
                    : "Reserve verified nearby CSC counters with 5-minute seat hold"}
                </p>
              </div>
            </Link>
            <Link
              href="/daily-updates"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 shadow-sm flex items-start gap-3 transition-all"
            >
              <Bell className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-900">
                  {isTa ? "இன்றைய அரசு அறிவிப்புகள்" : "My Day Daily Updates"}
                </div>
                <p className="text-slate-600 mt-0.5">
                  {isTa
                    ? "வேலைவாய்ப்புகள், கடைசித் தேதிகள் & போலி எச்சரிக்கைகள்"
                    : "Check today's jobs, deadlines & scam safety warnings"}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
