"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { BarChart3, CalendarCheck2, Database, Lock, ShieldAlert, ShieldCheck } from "lucide-react";

export default function PrivacyPolicyPage() {
  const { language, t } = useLanguage();
  const isTa = language === "ta";

  const sections = [
    {
      icon: Lock,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      title_ta: "1. AI உரையாடல் – பூஜ்ஜியத் தரவு சேமிப்பு (Zero-Retention)",
      title_en: "1. Zero-Retention AI Query Processing",
      desc_ta:
        "AI உதவியாளரிடம் கேட்கப்படும் கேள்விகள் நினைவகத்தில் தற்காலிகமாக மட்டுமே செயலாக்கப்படுகின்றன. ஆதார் எண், பான், மொபைல் எண் மற்றும் OTP போன்ற விவரங்கள் தானாக நீக்கப்பட்டு எங்கும் சேமிக்கப்படுவதில்லை.",
      desc_en:
        "Questions typed into the AI Assistant are processed ephemerally in memory. Aadhaar, PAN, mobile numbers, and OTP patterns are automatically scrubbed and never stored in logs or databases.",
    },
    {
      icon: CalendarCheck2,
      color: "bg-blue-50 text-[#0066CC] border-blue-200",
      title_ta: "2. CSC ஆன்லைன் ஸ்லாட் முன்பதிவு விவரங்கள்",
      title_en: "2. Minimal Data for CSC Slot Booking",
      desc_ta:
        "அருகிலுள்ள CSC மையத்தில் ஆன்லைன் ஸ்லாட் முன்பதிவு செய்யும்போது மட்டும் உங்கள் பெயர், 10 இலக்க மொபைல் எண் மற்றும் தேர்ந்தெடுக்கப்பட்ட சேவை விவரம் சம்பந்தப்பட்ட CSC மையத்தின் ஒப்புதலுக்காகவும் டிக்கெட் நிலை பார்க்கவும் பயன்படுத்தப்படும்.",
      desc_en:
        "When you reserve an online CSC slot, only your name, 10-digit mobile number, and booking slot details are shared with the chosen Admin-verified CSC center for approval and ticket status lookup.",
    },
    {
      icon: Database,
      color: "bg-amber-50 text-amber-800 border-amber-200",
      title_ta: "3. உலாவியில் சேமிக்கப்படும் விருப்பத்தேர்வுகள்",
      title_en: "3. Local Browser Preferences",
      desc_ta:
        "உங்கள் மொழித் தேர்வு (தமிழ்/ஆங்கிலம்), 'My District' மாவட்டத் தேர்வு மற்றும் 'My Day' சேமிக்கப்பட்ட அறிவிப்புகள் உங்கள் சொந்த சாதனத்தில் (localStorage) மட்டுமே சேமிக்கப்படுகின்றன.",
      desc_en:
        "Your language preference, selected Tamil Nadu district, and bookmarked Daily Updates stay locally inside your browser's localStorage under your complete control.",
    },
    {
      icon: BarChart3,
      color: "bg-purple-50 text-purple-700 border-purple-200",
      title_ta: "4. தனிநபர் அடையாளமற்ற பயன்பாட்டு அளவீடு",
      title_en: "4. Anonymous Aggregate Traffic Telemetry",
      desc_ta:
        "எந்த மாவட்டப் பக்கங்களும் சேவைகளும் மக்களுக்கு அதிகம் பயன்படுகின்றன என்பதை அறிய மொத்தப் பார்வை எண்ணிக்கை மற்றும் சராசரி நேர அளவு மட்டுமே தனிநபர் அடையாளமின்றி கணக்கிடப்படுகிறது.",
      desc_en:
        "We record anonymous aggregate page views and session duration to improve public service coverage across districts—never individual ad-tracking profiles or cross-site tracking cookies.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-11">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 flex items-center gap-1.5">
            <Link href="/" className="hover:text-white">
              {t("home")}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300">{t("privacyPolicy")}</span>
          </nav>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isTa ? "பூஜ்ஜியத் தரவு சேமிப்பு (Zero-Retention Privacy)" : "Zero-Retention Citizen Privacy"}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {isTa ? "தனியுரிமைக் கொள்கை (Privacy Policy)" : "Privacy Policy"}
          </h1>
          <p className="text-sm text-blue-100/90 max-w-3xl">
            {isTa
              ? "MAKKAL AI (SAISNOVA Technologies) குடிமக்களின் தனிநபர் தகவல்களை எவ்வாறு பாதுகாக்கிறது என்பதற்கான வெளிப்படையான கொள்கை."
              : "How MAKKAL AI (powered by SAISNOVA Technologies) protects citizen privacy with zero-retention architecture."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-10 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {sections.map((sec, idx) => {
              const Icon = sec.icon;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${sec.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {isTa ? sec.title_ta : sec.title_en}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isTa ? sec.desc_ta : sec.desc_en}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="bg-amber-50/80 border border-amber-200 rounded-3xl p-6 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold text-amber-900 mb-1">
                {isTa ? "முக்கிய பாதுகாப்பு வழிகாட்டுதல்" : "Official Submissions Safety Rule"}
              </div>
              {isTa
                ? "உங்கள் ஆதார், வங்கி கணக்கு, குடும்ப அட்டை எண் அல்லது OTP எண்களை எப்போதும் அதிகாரப்பூர்வ .gov.in / .tn.gov.in இணையதளங்கள் அல்லது அங்கீகரிக்கப்பட்ட CSC மையங்களில் நேரில் மட்டுமே உள்ளிடவும்."
                : "Never enter bank passwords, Aadhaar biometrics, or government OTPs on unverified sites. Always submit official statutory applications directly on .gov.in / .tn.gov.in portals."}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
              <span>
                {isTa ? "கடைசியாகப் புதுப்பிக்கப்பட்டது: டிசம்பர் 2026" : "Last Updated: December 2026"}
              </span>
            </div>
            <div className="flex items-center gap-4 font-bold">
              <Link href="/terms" className="text-[#0066CC] hover:underline">
                {t("termsOfUse")}
              </Link>
              <Link href="/help" className="text-[#0066CC] hover:underline">
                {t("help")}
              </Link>
              <Link href="/contact" className="text-[#0066CC] hover:underline">
                {isTa ? "தொடர்பு" : "Contact Us"}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
