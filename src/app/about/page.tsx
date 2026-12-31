"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function AboutPage() {
  const { language, t } = useLanguage();
  const isTa = language === "ta";

  const capabilities = [
    {
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      title_ta: "1. உடனடி தகுதி & ஆவணப் பட்டியல்",
      title_en: "1. Instant Eligibility & Document Check",
      desc_ta:
        "ஒவ்வொரு சேவையையும் தொட்டவுடன் தகுதி விதிகள், தேவையான ஆவணங்களின் சரிபார்ப்புப் பட்டியல் மற்றும் அரசு கட்டண விவரங்களை உடனே பார்க்கலாம்.",
      desc_en:
        "Tap any service or scheme to launch interactive eligibility checks, exact mandatory document lists, and official statutory fee breakdowns.",
    },
    {
      icon: CalendarCheck2,
      color: "bg-amber-50 text-amber-800 border-amber-200",
      title_ta: "2. 5 நிமிட CSC ஆன்லைன் ஸ்லாட் முன்பதிவு",
      title_en: "2. 5-Minute Online CSC Slot Booking",
      desc_ta:
        "திரையரங்கு டிக்கெட் போல அருகிலுள்ள அங்கீகரிக்கப்பட்ட CSC மையத்தில் நேரத்தையும் இருக்கையையும் 5 நிமிட லாக் உடன் முன்பதிவு செய்யலாம்.",
      desc_en:
        "Reserve verified nearby CSC desks with a 5-minute exclusive seat hold, online confirmation workflow, and live queue wait-time tracking.",
    },
    {
      icon: Bell,
      color: "bg-blue-50 text-blue-700 border-blue-200",
      title_ta: "3. தினசரி குடிமக்கள் அறிவிப்புகள் (My Day)",
      title_en: "3. My Day Daily Citizen Companion",
      desc_ta:
        "அரசு அறிவிப்புகள், வேலை வாய்ப்புகள் (TNPSC/TRB), கல்வி உதவித்தொகை கடைசித் தேதிகள் மற்றும் போலி இணைப்பு எச்சரிக்கைகள் தினமும் வெளியிடப்படுகின்றன.",
      desc_en:
        "Admin-verified daily notifications covering jobs, scholarship deadlines, district updates, and WhatsApp/APK scam safety alerts.",
    },
    {
      icon: Sparkles,
      color: "bg-purple-50 text-purple-700 border-purple-200",
      title_ta: "4. தமிழ் & ஆங்கில AI வழிகாட்டி",
      title_en: "4. Bilingual Civic AI Assistant",
      desc_ta:
        "சிக்கலான அரசாணைகள் மற்றும் நடைமுறைகளை எளிய தமிழ் அல்லது ஆங்கிலத்தில் கேள்வி கேட்டு உடனடி வழிகாட்டுதல் பெறலாம்.",
      desc_en:
        "Ask questions in Tamil or English with zero personal-data retention to receive clear step-by-step guidance grounded in official rules.",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <Header />

      {/* Dark Navy Hero Banner */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-11">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 flex items-center gap-1.5">
            <Link href="/" className="hover:text-white">
              {t("home")}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300">{t("about")}</span>
          </nav>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-white/10 text-amber-300 border border-white/15">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t("tagline")}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            {isTa ? "மக்கள் AI – எங்களைப் பற்றி" : "About MAKKAL AI"}
          </h1>
          <p className="text-sm sm:text-base text-blue-100/90 max-w-3xl leading-relaxed">
            {isTa
              ? "தமிழ்நாட்டு மக்கள் ஒவ்வொருவரும் அரசு சேவைகள், நலத்திட்டங்கள், ஆவணங்கள் மற்றும் CSC மைய முன்பதிவைத் தங்களின் தாய்மொழியிலேயே மிக எளிதாக அணுக உருவாக்கப்பட்ட தன்னாட்சி மக்கள் தொழில்நுட்பத் தளம்."
              : "An independent GovTech and Civic AI Super Platform bridging the gap between Tamil Nadu citizens and public administration through verified bilingual guidance and verified CSC slot access."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-10 sm:py-12 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Visual Highlight Card */}
          <div className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#008CFF] text-white rounded-3xl p-8 sm:p-10 shadow-xl flex flex-col md:flex-row items-center gap-8">
            <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full shrink-0 flex items-center justify-center drop-shadow-[0_0_28px_rgba(0,140,255,0.45)]">
              <Image
                src="/assets/icon-512x512.png"
                alt="MAKKAL AI Official Logo"
                width={160}
                height={160}
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="space-y-3 text-center md:text-left">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {isTa
                  ? "குடிமக்களை மையமாகக் கொண்ட AI & CSC தளம்"
                  : "Citizen-Centric Artificial Intelligence & CSC Network"}
              </h2>
              <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
                {isTa
                  ? "அரசு அலுவலகங்கள் மற்றும் இணையதளங்களில் உள்ள சிக்கலான நிர்வாக மொழியை மாற்றி, பொதுமக்கள் நேரடியாக தகுதி, ஆவணங்கள் மற்றும் அருகிலுள்ள CSC மைய ஸ்லாட்டை ஒரே இடத்தில் பெற MAKKAL AI உதவுகிறது."
                  : "By converting complex administrative circulars into plain Tamil and English checklists—and pairing them with verified nearby CSC scheduling—MAKKAL AI ensures no eligible citizen misses rightful public benefits."}
              </p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3 pt-1">
                <Link
                  href="/services"
                  className="px-4 py-2 rounded-xl bg-[#FFB800] hover:bg-amber-300 text-[#050505] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>{isTa ? "சேவைகளைப் பார்க்க" : "Explore Services"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/book"
                  className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isTa ? "CSC ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 3-Step Citizen Mission */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                1
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                {isTa ? "கண்டறியுங்கள் (Discover)" : "Discover Services"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTa
                  ? "வருவாய் சான்றிதழ்கள் முதல் கல்வி உதவித்தொகைகள் மற்றும் வேலைவாய்ப்புகள் வரை தமிழ்நாட்டின் 12 முக்கிய பிரிவுகளில் சேவைகளை ஒரே இடத்தில் கண்டறியலாம்."
                  : "Find certificates, welfare schemes, scholarships, and public job guides organized across 12 essential Tamil Nadu service categories."}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                2
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                {isTa ? "புரிந்துகொள்ளுங்கள் (Understand)" : "Understand Requirements"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTa
                  ? "வருமான வரம்புகள், வயது வரம்பு, தேவையான ஆவணங்கள் மற்றும் அரசு கட்டணங்களைத் தமிழிலும் ஆங்கிலத்திலும் விண்ணப்பிக்கும் முன்பே சரிபார்க்கலாம்."
                  : "Verify income caps, age rules, required scan formats, and official fees in plain Tamil or English before applying."}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                {isTa ? "அணுகுங்கள் (Access)" : "Access Portals & CSCs"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTa
                  ? "போலி இணைப்புகளிலிருந்து பாதுகாப்பாக tnesevai / tn.gov.in தளங்களுக்குச் செல்லலாம் அல்லது அருகிலுள்ள அங்கீகரிக்கப்பட்ட CSC மையத்தில் ஆன்லைன் ஸ்லாட் பதிவு செய்யலாம்."
                  : "Navigate safely to official .tn.gov.in portals or reserve a verified nearby CSC online slot with live wait-time visibility."}
              </p>
            </div>
          </div>

          {/* Super Platform Capabilities */}
          <section className="space-y-5">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0066CC]">
                {isTa ? "முக்கிய சிறப்பம்சங்கள்" : "Platform Capabilities"}
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {isTa
                  ? "மக்கள் AI சூப்பர் தளத்தில் என்னென்ன வசதிகள் உள்ளன?"
                  : "Inside the MAKKAL AI Digital Citizen Ecosystem"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {capabilities.map((cap, idx) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={idx}
                    className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4"
                  >
                    <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${cap.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                        {isTa ? cap.title_ta : cap.title_en}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {isTa ? cap.desc_ta : cap.desc_en}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* How Information Is Verified + Technology Architecture */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    GovTech Architecture & AI Systems
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    Powered by <span className="text-primary">SAISNOVA Technologies</span>
                  </h3>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-secondary border border-blue-200">
                  Civic Tech
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTa
                  ? "MAKKAL AI தளம் SAISNOVA Technologies நிறுவனத்தின் பாதுகாப்பான கிளவுட் கட்டமைப்பில், 38 தமிழ்நாடு மாவட்டங்களுக்கான சரிபார்க்கப்பட்ட சேவைகள், CSC வரிசை மேலாண்மை மற்றும் தனியுரிமைப் பாதுகாப்புடன் வடிவமைக்கப்பட்டுள்ளது."
                  : "Architected by SAISNOVA Technologies, MAKKAL AI powers verified 38-district civic catalogs, real-time CSC online/walk-in desk orchestration, and privacy-first conversational guidance."}
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  href="/csc/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#0066CC]" />
                  <span>{isTa ? "CSC மையம் பதிவு செய்க" : "Register CSC Partner"}</span>
                </Link>
                <Link
                  href="/daily-updates"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0066CC] text-xs font-bold transition-colors"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{isTa ? "இன்றைய அறிவிப்புகள்" : "View Daily Updates"}</span>
                </Link>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-extrabold text-slate-900">
                  {isTa ? "தகவல் சரிபார்ப்பு நடைமுறை" : "Editorial Verification Standard"}
                </h3>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {isTa
                      ? "அனைத்து சேவை விதிகளும் tn.gov.in, tnesevai.tn.gov.in மற்றும் அரசாணைகளிலிருந்து மட்டுமே தொகுக்கப்படுகின்றன."
                      : "All guides reference official tn.gov.in, tnesevai.tn.gov.in, and department circulars."}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {isTa
                      ? "தகுதியுள்ள CSC மையங்கள் Admin சரிபார்ப்புக்குப் பிறகே பொதுப் பட்டியலில் காண்பிக்கப்படும்."
                      : "CSC partners appear for booking only after manual Admin verification of location & operator ID."}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {isTa
                      ? "காலாவதியான வேலைவாய்ப்புகள் மற்றும் அறிவிப்புகள் உடனுக்குடன் மூடப்பட்டதாகக் குறிக்கப்படும்."
                      : "Expired job notices and deadlines are flagged promptly so citizens never waste time on closed portals."}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Independent Civic Status */}
          <div className="bg-amber-50/80 border border-amber-200 rounded-3xl p-6 sm:p-8 space-y-3">
            <div className="flex items-center space-x-2 text-amber-900 font-bold text-base">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              <span>
                {isTa
                  ? "முக்கிய தன்னாட்சி தளம் அறிவிப்பு"
                  : "Independent Civic Architecture Disclosure"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {isTa
                ? "MAKKAL AI என்பது தமிழ்நாடு அரசுடன் இணைக்கப்பட்ட அதிகாரப்பூர்வ இணையதளம் அல்ல. இது பொது நலனுக்காக உருவாக்கப்பட்ட தன்னாட்சி தொழில்நுட்ப தளமாகும். நாங்கள் பயனர்களின் தனிநபர் ஆவணங்களை சேமிப்பதோ அரசு விண்ணப்பங்களை நேரடியாக முடிப்பதோ இல்லை. உங்கள் விண்ணப்பங்களை அதிகாரப்பூர்வ தமிழ்நாடு இ-சேவை தளத்திலேயே (tnesevai.tn.gov.in) மேற்கொள்ளுமாறு கேட்டுக்கொள்கிறோம்."
                : "MAKKAL AI is an independent civic technology initiative designed to simplify public access. It is not owned, operated, or endorsed by the Government of Tamil Nadu. We do not process government applications, collect statutory fees, or store sensitive citizen identity credentials. For all official filings, citizens should use official government portals."}
            </p>
          </div>

          {/* Privacy & Terms Anchor Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div id="privacy" className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                <Lock className="w-5 h-5 text-secondary" />
                <span>{t("privacyPolicy")}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTa
                  ? "எங்கள் தளத்தில் சேவைகளைப் பார்க்கவோ AI வழிகாட்டியிடம் கேட்கவோ கணக்கு தேவையில்லை. AI உரையாடல்கள் சேமிக்கப்படுவதில்லை."
                  : "Public browsing and AI guidance require zero registration. Conversational queries are processed ephemerally with PII scrubbing."}
              </p>
              <Link href="/privacy" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0066CC] hover:underline">
                <span>{isTa ? "முழு தனியுரிமைக் கொள்கை" : "Read Full Privacy Policy"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div id="terms" className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                <FileText className="w-5 h-5 text-secondary" />
                <span>{t("termsOfUse")}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTa
                  ? "இத்தளத்தில் வழங்கப்படும் தகவல்கள் பொதுமக்கள் விழிப்புணர்வுக்காக மட்டுமே. இறுதி முடிவுகளுக்கு tn.gov.in தளத்தைச் சரிபார்க்கவும்."
                  : "Guides are compiled in good faith from public circulars. Always verify live statutory rules and fees on tn.gov.in."}
              </p>
              <Link href="/terms" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0066CC] hover:underline">
                <span>{isTa ? "முழு பயன்பாட்டு விதிமுறைகள்" : "Read Full Terms of Use"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
