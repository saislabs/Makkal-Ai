"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { FeedbackModal } from "@/components/public/FeedbackModal";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import {
  ArrowRight,
  Building2,
  Clock,
  HelpCircle,
  MessageSquare,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Ticket,
} from "lucide-react";

export default function ContactPage() {
  const { language, t } = useLanguage();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const isTa = language === "ta";

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-11">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 flex items-center gap-1.5">
            <Link href="/" className="hover:text-white">
              {t("home")}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300">{isTa ? "தொடர்புக்கு" : "Contact"}</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {isTa ? "தொடர்பு & குடிமக்கள் ஆதரவு மையம்" : "Contact & Platform Support Hub"}
          </h1>
          <p className="text-sm sm:text-base text-blue-100/90 max-w-3xl">
            {isTa
              ? "தகவல் திருத்தங்கள், போலி இணையதளப் புகார்கள், CSC மைய கூட்டாளர் இணைப்பு அல்லது அரசு உதவி எண்களுக்கான முழுமையான தொடர்பு வழிகாட்டி."
              : "Submit portal corrections, report suspicious links, manage CSC partner onboarding inquiries, or reach official Tamil Nadu citizen helplines."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-10 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Primary Support Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Editorial & Link Corrections */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0066CC] border border-blue-200 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {isTa ? "தகவல் & இணைப்புத் திருத்தங்கள்" : "Editorial & Link Corrections"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isTa
                    ? "முக்கிய தனிநபர் ஆவணங்களைப் பகிராமல், அரசு கட்டண மாற்றம், கடைசி தேதி அல்லது இணைப்புத் திருத்தங்களை எங்கள் குழுவிற்கு அனுப்பலாம்."
                    : "Report outdated official portal URLs, updated fee schedules, or eligibility rule changes without sharing any personal documents."}
                </p>
              </div>
              <Button onClick={() => setFeedbackOpen(true)} size="sm" className="rounded-xl gap-2 w-full justify-center">
                <MessageSquare className="w-4 h-4" />
                <span>{isTa ? "கருத்துப் படிவத்தைத் திற" : "Open Feedback Form"}</span>
              </Button>
            </div>

            {/* CSC Partner Onboarding */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {isTa ? "CSC மையம் இணைப்பு & ஒப்புதல்" : "CSC Partner Onboarding"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isTa
                    ? "புதிய இ-சேவை / CSC மையத்தை இணைக்கப் பதிவு செய்யுங்கள். Admin சரிபார்ப்புக்குப் பிறகு உங்கள் ஆன்லைன் & நேரடி வரிசை பேனல் உடனே செயல்படும்."
                    : "Register your Tamil Nadu CSC / e-Sevai center for online & walk-in queue management. Verified by MAKKAL AI Admin before going live."}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/csc/register"
                  className="flex-1 text-center px-3 py-2.5 rounded-xl bg-[#07152D] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                >
                  {isTa ? "CSC பதிவு" : "Register CSC"}
                </Link>
                <Link
                  href="/csc/login"
                  className="flex-1 text-center px-3 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors"
                >
                  {isTa ? "CSC உள்நுழைவு" : "Partner Login"}
                </Link>
              </div>
            </div>

            {/* Slot Booking & Ticket Status */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                  <Ticket className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {isTa ? "CSC ஸ்லாட் & டிக்கெட் உதவி" : "Citizen Booking & Ticket Help"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isTa
                    ? "நீங்கள் முன்பதிவு செய்த CSC டிக்கெட்டின் ஒப்புதல் நிலை, காத்திருப்பு நேரம் அல்லது 5 நிமிட ஸ்லாட் முன்பதிவை உடனே சரிபார்க்கலாம்."
                    : "Check real-time CSC approval status, live counter wait time, or book a fresh 5-minute held online CSC desk slot."}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/track"
                  className="flex-1 text-center px-3 py-2.5 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] text-xs font-extrabold transition-colors"
                >
                  {isTa ? "டிக்கெட் நிலை" : "Track Ticket"}
                </Link>
                <Link
                  href="/book"
                  className="flex-1 text-center px-3 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors"
                >
                  {isTa ? "புதிய முன்பதிவு" : "Book Slot"}
                </Link>
              </div>
            </div>
          </div>

          {/* Official Government Helplines & Cyber Scam Reporting */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <PhoneCall className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isTa ? "அதிகாரப்பூர்வ அரசு குறைதீர்ப்பு & பாதுகாப்பு எண்கள்" : "Official Tamil Nadu Grievances & Safety Numbers"}
                </h2>
              </div>
              <Link href="/help" className="text-xs font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1">
                <span>{isTa ? "அனைத்து உதவி எண்கள் & FAQs" : "All Helplines & FAQs"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-extrabold text-slate-900">
                  {isTa ? "தமிழ்நாடு குடிமக்கள் உதவி" : "TN Citizen Helpline"}
                </div>
                <a href="tel:1100" className="inline-block text-lg font-extrabold text-[#0066CC] hover:underline">
                  1100
                </a>
                <p className="text-slate-600">
                  {isTa ? "அரசு சேவைகள் & சான்றிதழ் தாமதப் புகார்கள்" : "Certificate delays & department grievances"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-extrabold text-slate-900">
                  {isTa ? "இ-சேவை தொழில்நுட்ப உதவி" : "TNeGA e-Sevai Support"}
                </div>
                <a href="tel:04440154000" className="inline-block text-base font-extrabold text-[#0066CC] hover:underline">
                  044-40154000
                </a>
                <p className="text-slate-600">
                  {isTa ? "tnesevai.tn.gov.in இணையதள உதவி" : "Official e-Sevai portal technical help"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-extrabold text-slate-900">
                  {isTa ? "மகளிர் பாதுகாப்பு உதவி" : "Women Helpline"}
                </div>
                <a href="tel:181" className="inline-block text-lg font-extrabold text-[#0066CC] hover:underline">
                  181
                </a>
                <p className="text-slate-600">
                  {isTa ? "24 மணி நேர மகளிர் நலன் & பாதுகாப்பு" : "24x7 women welfare & emergency support"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                <div className="font-extrabold text-rose-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>{isTa ? "சைபர் மோசடி புகார்" : "Cyber Fraud Helpline"}</span>
                </div>
                <a href="tel:1930" className="inline-block text-lg font-extrabold text-rose-700 hover:underline">
                  1930
                </a>
                <p className="text-rose-800/80">
                  {isTa ? "போலி APK / WhatsApp திட்ட மோசடி புகார்கள்" : "Report fake scheme links & APK scams"}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0066CC] shrink-0" />
                <span>
                  {isTa
                    ? "MAKKAL AI (SAISNOVA Technologies) குழு வழிகாட்டி திருத்தக் கருத்துகளைத் தினமும் மதிப்பாய்வு செய்கிறது."
                    : "The MAKKAL AI (SAISNOVA Technologies) editorial desk reviews citizen correction reports daily."}
                </span>
              </div>
              <Link href="/help" className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1 shrink-0">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{isTa ? "FAQs பார்க்க" : "Browse FAQs"}</span>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <Footer />
    </div>
  );
}
