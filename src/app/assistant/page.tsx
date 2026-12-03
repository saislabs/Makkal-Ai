"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { AIChatInterface } from "@/components/chat/AIChatInterface";
import { BrandLoader } from "@/components/shared/BrandLoader";
import { ShieldCheck } from "lucide-react";

function AssistantContent() {
  const { language } = useLanguage();
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";

  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFC]">
      <Header />

      <main id="main-content" className="flex-1 py-8 sm:py-10 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Breadcrumb & Title matching /services and /schemes */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <nav aria-label="Breadcrumb" className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                <Link href="/" className="hover:text-secondary">
                  {language === "ta" ? "முகப்பு" : "Home"}
                </Link>{" "}
                <span aria-hidden="true">/</span>{" "}
                <span aria-current="page">{language === "ta" ? "AI உதவியாளர்" : "AI Assistant"}</span>
              </nav>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#07152D] tracking-tight break-words">
                {language === "ta"
                  ? "மக்கள் AI – பொது சேவை வழிகாட்டி"
                  : "MAKKAL AI – Public Service Assistant"}
              </h1>
              <p className="text-slate-600 mt-2 max-w-3xl text-sm sm:text-base">
                {language === "ta"
                  ? "தமிழ்நாடு அரசு சேவைகள், சான்றிதழ்கள், நலத்திட்டங்கள் மற்றும் தேவையான ஆவணங்கள் குறித்து தமிழ் அல்லது ஆங்கிலத்தில் உடனடி வழிகாட்டுதல் பெறுங்கள்."
                  : "Ask questions in Tamil or English to get verified eligibility rules, required documents, statutory fees, and official portal links."}
              </p>
            </div>

            <div className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0 self-start md:self-auto">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {language === "ta"
                  ? "தனியுரிமை பாதுகாப்பு • தரவு சேமிக்கப்படாது"
                  : "Zero Data Stored • Private Session"}
              </span>
            </div>
          </div>

          {/* Embedded Chat Interface Card */}
          <AIChatInterface initialQuery={query} />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] p-6">
          <BrandLoader
            size="lg"
            label="MAKKAL AI"
            sublabel="Starting private AI assistant..."
          />
        </div>
      }
    >
      <AssistantContent />
    </Suspense>
  );
}
