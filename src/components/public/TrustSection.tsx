"use client";

import React from "react";
import { useLanguage } from "@/context/LanguageContext";
import { AlertCircle, ExternalLink } from "lucide-react";

export const TrustSection: React.FC = () => {
  const { language } = useLanguage();

  const officialSources = [
    { name: "Government of Tamil Nadu", url: "https://www.tn.gov.in" },
    { name: "TNeGA e-Sevai Portal", url: "https://www.tnesevai.tn.gov.in" },
    { name: "Tamil Nilam Land Records", url: "https://eservices.tn.gov.in" },
    { name: "UIDAI myAadhaar", url: "https://myaadhaar.uidai.gov.in" },
  ];

  return (
    <section className="py-6 sm:py-8 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Civic Trust & Independent Platform Notice */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 text-xs text-slate-600 flex flex-col sm:flex-row items-start gap-4 shadow-sm">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 flex-1">
            <div className="font-bold text-slate-800 text-sm">
              {language === "ta"
                ? "தன்னாட்சி பொது சேவை தகவல் தளம் – அறிவிப்பு"
                : "Independent Civic Information Notice"}
            </div>
            <p className="leading-relaxed">
              {language === "ta"
                ? "MAKKAL AI என்பது தமிழ்நாட்டு குடிமக்களுக்கு அரசு நடைமுறைகள், விண்ணப்பிக்கும் தகுதிகள் மற்றும் ஆவணங்கள் பற்றிய விழிப்புணர்வை ஏற்படுத்த உருவாக்கப்பட்ட தன்னாட்சி வழிகாட்டி தளம். இது தமிழ்நாடு அரசின் அதிகாரப்பூர்வ இணையதளம் அல்ல. நாங்கள் அரசு விண்ணப்பங்களை நேரடியாக ஏற்பதோ கட்டணம் வசூலிப்பதோ இல்லை. அனைத்து தகவல்களும் பொதுவெளியில் உள்ள அதிகாரப்பூர்வ அரசு அறிவிப்புகள் மற்றும் அரசாணைகளின் அடிப்படையில் சரிபார்க்கப்பட்டுள்ளன."
                : "MAKKAL AI is an independent public information and civic assistance initiative. This is NOT an official Government of Tamil Nadu website. We do not directly issue certificates or process applications. All procedures, eligibility rules, and checklists are compiled and audited strictly from official government gazettes, department portals, and citizen charters to help citizens navigate public services effortlessly."}
            </p>
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-secondary">
              <span className="text-slate-500 font-normal">
                {language === "ta" ? "சரிபார்க்கப்பட்ட அதிகாரப்பூர்வ தளங்கள்:" : "Verified Official Portals:"}
              </span>
              {officialSources.map((source) => (
                <a
                  key={source.url}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline flex items-center space-x-1"
                >
                  <span>{source.name}</span>
                  <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
