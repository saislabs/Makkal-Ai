"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { CalendarClock, FileCheck2, Scale, ShieldAlert, Sparkles } from "lucide-react";

export default function TermsPage() {
  const { language, t } = useLanguage();
  const isTa = language === "ta";

  const rules = [
    {
      icon: Scale,
      color: "bg-blue-50 text-[#0066CC] border-blue-200",
      title_ta: "1. அரசு சாரா தன்னாட்சி தகவல் தளம்",
      title_en: "1. Independent Non-Government Civic Platform",
      desc_ta:
        "MAKKAL AI, SAISNOVA Technologies நிறுவனத்தால் பொதுமக்கள் வழிகாட்டுதலுக்காக உருவாக்கப்பட்ட தன்னாட்சி தொழில்நுட்பத் தளம். இது தமிழ்நாடு அரசு அல்லது இந்திய அரசின் அதிகாரப்பூர்வ இணையதளம் அல்ல.",
      desc_en:
        "MAKKAL AI is built and operated by SAISNOVA Technologies as an independent public-interest technology directory. It is not affiliated with, operated by, or endorsed by the Government of Tamil Nadu or Government of India.",
    },
    {
      icon: FileCheck2,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      title_ta: "2. அதிகாரப்பூர்வ ஆதார & அரசாணை விதி",
      title_en: "2. Official Source Verification Rule",
      desc_ta:
        "கட்டணங்கள், தகுதி விதிகள், கடைசித் தேதிகள் மற்றும் ஆவணப் பட்டியல்கள் பொது அரசாணைகளிலிருந்து தொகுக்கப்பட்டவை. அரசு விதிகள் அவ்வப்போது மாறக்கூடும் என்பதால் விண்ணப்பிக்கும் முன் அதிகாரப்பூர்வ .tn.gov.in தளத்தில் சரிபார்க்கவும்.",
      desc_en:
        "Statutory fees, age limits, eligibility criteria, and circulars are compiled from public official notices. Because government notifications update periodically, citizens should verify live rules on linked .gov.in / .tn.gov.in portals prior to submission.",
    },
    {
      icon: ShieldAlert,
      color: "bg-amber-50 text-amber-800 border-amber-200",
      title_ta: "3. கட்டணம் வசூலிக்கப்படுவதில்லை",
      title_en: "3. Zero Intermediary Fee Collection",
      desc_ta:
        "MAKKAL AI எந்தவொரு அரசுக் கட்டணத்தையும் ஆன்லைனில் வசூலிப்பதில்லை அல்லது குடிமக்கள் சார்பாக நேரடியாக விண்ணப்பங்களைச் சமர்ப்பிப்பதில்லை. அனைத்துப் பொதுமக்கள் வழிகாட்டிகளும் 100% இலவசம்.",
      desc_en:
        "MAKKAL AI never charges citizens for accessing guides, checking eligibility, holding CSC desk slots, or querying the AI Assistant, and never accepts government application fees online.",
    },
    {
      icon: CalendarClock,
      color: "bg-purple-50 text-purple-700 border-purple-200",
      title_ta: "4. 5 நிமிட CSC ஸ்லாட் முன்பதிவு நியாயப் பயன்பாடு",
      title_en: "4. Fair Use of 5-Min CSC Seat Holds",
      desc_ta:
        "ஆன்லைன் CSC ஸ்லாட் 5 நிமிடத்திற்குப் பூட்டப்படும்போது உண்மையான விவரங்களுடன் முன்பதிவு செய்ய வேண்டும். அதிகப்படியான போலி முன்பதிவுகள் தானாகவே நிராகரிக்கப்படும்; CSC மையம் நேரத்தை மாற்றவோ நிராகரிக்கவோ உரிமை உண்டு.",
      desc_en:
        "5-minute online CSC seat holds are meant for genuine citizens visiting an Admin-verified CSC center. Duplicate or abusive bookings may be rejected by the CSC operator or rate-limited automatically.",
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
            <span className="text-amber-300">{t("termsOfUse")}</span>
          </nav>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 border border-white/15 text-xs font-bold">
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isTa ? "சுயாதீன பொது தகவல் அறிவிப்பு" : "Independent Public Information Terms"}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {isTa ? "பயன்பாட்டு விதிமுறைகள் (Terms & Conditions)" : "Terms & Conditions"}
          </h1>
          <p className="text-sm text-blue-100/90 max-w-3xl">
            {isTa
              ? "MAKKAL AI தளத்தின் வழிகாட்டிகள், CSC ஸ்லாட் முன்பதிவு மற்றும் பொறுப்புத் துறப்புக்கான விதிமுறைகள்."
              : "Guidelines governing public service directories, AI guidance, and CSC online slot reservations on MAKKAL AI."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-10 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rules.map((rule, idx) => {
              const Icon = rule.icon;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${rule.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {isTa ? rule.title_ta : rule.title_en}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isTa ? rule.desc_ta : rule.desc_en}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
              <span>
                {isTa
                  ? "பிழையான தகவல் அல்லது மூடப்பட்ட அறிவிப்புகளைக் கண்டால் உடனே எங்கள் தொடர்பு பக்கத்தில் தெரியப்படுத்துங்கள்."
                  : "Found an outdated rule, fee change, or closed notification? Report it anytime on our Contact & Support page."}
              </span>
            </div>
            <div className="flex items-center gap-4 font-bold shrink-0">
              <Link href="/privacy" className="text-[#0066CC] hover:underline">
                {t("privacyPolicy")}
              </Link>
              <Link href="/about" className="text-[#0066CC] hover:underline">
                {t("about")}
              </Link>
              <Link href="/contact" className="text-[#0066CC] hover:underline">
                {isTa ? "தொடர்பு" : "Contact"}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
