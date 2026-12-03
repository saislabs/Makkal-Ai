"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import {
  ShieldCheck,
  Sparkles,
  Heart,
  Globe2,
  Lock,
  FileText,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function AboutPage() {
  const { language, t } = useLanguage();

  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFC]">
      <Header />

      <main id="main-content" className="flex-1 py-12 min-w-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Hero Banner */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-blue-100 text-blue-800">
              <Sparkles className="w-3.5 h-3.5 text-secondary" />
              <span>{t("tagline")}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              {language === "ta" ? "மக்கள் AI – எங்களைப் பற்றி" : "About MAKKAL AI"}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
              {language === "ta"
                ? "தமிழ்நாட்டு மக்கள் ஒவ்வொருவரும் அரசு சேவைகள் மற்றும் நலத்திட்டங்களை தங்களின் தாய்மொழியிலேயே மிக எளிதாக அறிந்துகொள்ள உருவாக்கப்பட்ட மக்கள் தொழில்நுட்பத் தளம்."
                : "An independent GovTech and Civic AI initiative bridging the gap between citizen needs and public administration through verified, bilingual, accessible guidance."}
            </p>
          </div>

          {/* Visual Highlight Card */}
          <div className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#008CFF] text-white rounded-3xl p-8 sm:p-12 shadow-xl flex flex-col md:flex-row items-center gap-8">
            <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full shrink-0 flex items-center justify-center drop-shadow-[0_0_28px_rgba(0,140,255,0.45)]">
              <Image
                src="/assets/icon-512x512.png"
                alt="MAKKAL AI Official Logo"
                width={176}
                height={176}
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="space-y-3 text-center md:text-left">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {language === "ta"
                  ? "குடிமக்களை மையமாகக் கொண்ட AI வழிகாட்டி"
                  : "Citizen-Centric Artificial Intelligence"}
              </h2>
              <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
                {language === "ta"
                  ? "அரசு அலுவலகங்கள் மற்றும் இணையதளங்களில் உள்ள சிக்கலான நிர்வாக மொழியை மாற்றி, பொதுமக்கள் நேரடியாக தங்களுக்குத் தேவையான தகவலைப் பெற MAKKAL AI உதவுகிறது."
                  : "By converting complex administrative circulars into plain Tamil and English checklists, MAKKAL AI ensures no eligible citizen misses out on their rightful government benefits."}
              </p>
            </div>
          </div>

          {/* Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                1
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                {language === "ta" ? "கண்டறியுங்கள் (Discover)" : "Discover Services"}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === "ta"
                  ? "வருவாய் சான்றிதழ்கள் முதல் கல்வி உதவித்தொகைகள் வரை தமிழ்நாட்டின் முக்கிய அரசு சேவைகளையும் நலத்திட்டங்களையும் ஒரே இடத்தில் கண்டறியலாம்."
                  : "Find certificates, permits, pensions, and youth scholarships indexed across major Tamil Nadu government departments."}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                2
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                {language === "ta" ? "புரிந்துகொள்ளுங்கள் (Understand)" : "Understand Requirements"}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === "ta"
                  ? "வருமான வரம்புகள், வயது வரம்பு, நில வரம்புகள் மற்றும் தேவையான ஆவணங்களை எளிய தமிழில் தெரிந்துகொள்ளலாம்."
                  : "Know your eligibility, document formats, scan limits, and exact statutory fees before applying."}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                {language === "ta" ? "அணுகுங்கள் (Access)" : "Access Official Portals"}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === "ta"
                  ? "போலி இணைப்புகளிலிருந்து பாதுகாப்பாக அதிகாரப்பூர்வ tnesevai மற்றும் tn.gov.in தளங்களுக்கு நேரடி அணுகல்."
                  : "Direct links to genuine e-Sevai, UIDAI, and departmental portals free of fraud, ads, or intermediaries."}
              </p>
            </div>
          </div>

          {/* Technology Architecture Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-3 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  GovTech Architecture & AI Systems
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                  Powered by <span className="text-primary">SAISNOVA Technologies</span>
                </h3>
              </div>
              <span className="self-start sm:self-auto text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-secondary border border-blue-200">
                Civic Technology
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {language === "ta"
                ? "MAKKAL AI தளம் SAISNOVA Technologies நிறுவனத்தின் பாதுகாப்பான செயற்கை நுண்ணறிவு மற்றும் கிளவுட் கட்டமைப்பில், தமிழ்நாட்டு குடிமக்கள் அனைவரும் சம வாய்ப்புடன் அரசு சேவைகளை எளிதில் பெறக்கூடிய வகையில் வடிவமைக்கப்பட்டுள்ளது."
                : "MAKKAL AI is architected and powered by SAISNOVA Technologies, delivering robust conversational AI, document verification engines, and intuitive citizen access workflows."}
            </p>
          </div>

          {/* Independent Civic Status */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 sm:p-8 space-y-3">
            <div className="flex items-center space-x-2 text-amber-900 font-bold text-base">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              <span>
                {language === "ta"
                  ? "முக்கிய தன்னாட்சி தளம் அறிவிப்பு"
                  : "Independent Civic Architecture Disclosure"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {language === "ta"
                ? "MAKKAL AI என்பது தமிழ்நாடு அரசுடன் இணைக்கப்பட்ட அதிகாரப்பூர்வ இணையதளம் அல்ல. இது பொது நலனுக்காக உருவாக்கப்பட்ட தன்னாட்சி தொழில்நுட்ப தளமாகும். நாங்கள் பயனர்களின் தனிநபர் ஆவணங்களை சேமிப்பதோ அரசு விண்ணப்பங்களை நேரடியாக முடிப்பதோ இல்லை. உங்கள் விண்ணப்பங்களை அதிகாரப்பூர்வ தமிழ்நாடு இ-சேவை தளத்திலேயே (tnesevai.tn.gov.in) மேற்கொள்ளுமாறு கேட்டுக்கொள்கிறோம்."
                : "MAKKAL AI is an independent civic technology initiative designed to simplify public access. It is not owned, operated, or endorsed by the Government of Tamil Nadu. We do not process government applications, collect official fees, or store sensitive citizen identity credentials. For all official filings, citizens should use official government portals."}
            </p>
          </div>

          {/* Privacy & Terms Anchor */}
          <div id="privacy" className="space-y-4 pt-6 border-t border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <Lock className="w-5 h-5 text-secondary" />
              <span>{t("privacyPolicy")}</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {language === "ta"
                ? "நாங்கள் குடிமக்களின் தனியுரிமையை மிக உயர்வாக மதிக்கிறோம். எங்கள் தளத்தில் கேள்விகள் கேட்கவோ சேவைகளை பார்க்கவோ பதிவு செய்ய தேவையில்லை. நீங்கள் உள்ளிடும் எந்த ஒரு ஆவணமோ விவரமோ சேமிக்கப்படுவதில்லை."
                : "We do not sell, track, or share user data. Browsing public service checklists and asking queries does not require submitting sensitive documents. All queries are handled in real-time."}
            </p>
          </div>

          <div id="terms" className="space-y-4 pt-6 border-t border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-secondary" />
              <span>{t("termsOfUse")}</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {language === "ta"
                ? "இத்தளத்தில் வழங்கப்படும் தகவல்கள் பொதுமக்கள் விழிப்புணர்வுக்காக மட்டுமே. அரசு விதிகள் மற்றும் கட்டணங்கள் அவ்வப்போது அரசால் மாற்றப்படலாம். இறுதி முடிவுகளுக்கு அதிகாரப்பூர்வ தமிழ்நாடு அரசு அரசாணைகளை சரிபார்க்கவும்."
                : "All informational guides are compiled in good faith based on public government circulars. Government rules, quotas, and fees may change per official state notifications. Always verify final guidelines on tn.gov.in."}
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
