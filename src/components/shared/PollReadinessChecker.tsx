"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { DocumentRequirement } from "@/types/service";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  HelpCircle,
  X,
} from "lucide-react";

type PollAnswer = "yes" | "no" | undefined;

interface PollReadinessCheckerProps {
  title: string;
  eligibilityRules: string[];
  requiredDocuments: DocumentRequirement[];
  officialUrl?: string;
  language: "ta" | "en";
  onBookCscClick?: () => void;
  bookCscHref?: string;
}

export const PollReadinessChecker: React.FC<PollReadinessCheckerProps> = ({
  title,
  eligibilityRules,
  requiredDocuments,
  language,
  onBookCscClick,
  bookCscHref = "/book",
}) => {
  const [eligAnswers, setEligAnswers] = useState<Record<number, PollAnswer>>({});
  const [docAnswers, setDocAnswers] = useState<Record<string, PollAnswer>>({});

  const answeredEligCount = useMemo(
    () => eligibilityRules.filter((_, i) => eligAnswers[i] !== undefined).length,
    [eligibilityRules, eligAnswers]
  );

  const answeredDocCount = useMemo(
    () => requiredDocuments.filter((d) => docAnswers[d.id] !== undefined).length,
    [requiredDocuments, docAnswers]
  );

  const hasEligNo = eligibilityRules.some((_, i) => eligAnswers[i] === "no");
  const missingMandatoryDocs = requiredDocuments.filter(
    (d) => d.mandatory && docAnswers[d.id] === "no"
  );
  const allEligYes =
    eligibilityRules.length > 0 && eligibilityRules.every((_, i) => eligAnswers[i] === "yes");
  const allMandatoryDocsReady = requiredDocuments
    .filter((d) => d.mandatory)
    .every((d) => docAnswers[d.id] === "yes");

  return (
    <div className="space-y-5">
      {/* 1. Eligibility Poll */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
              {language === "ta"
                ? "படி 1: தகுதி சரிபார்ப்பு Poll (ஆம் / இல்லை டிக் செய்யவும்)"
                : "Step 1: Quick Eligibility Poll (Tick Yes / No)"}
            </h3>
            <p className="text-[11px] text-slate-500">
              {answeredEligCount} / {eligibilityRules.length}{" "}
              {language === "ta" ? "கேள்விகளுக்கு பதிலளிக்கப்பட்டது" : "criteria answered"}
            </p>
          </div>
          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            FREE Self-Check
          </span>
        </div>

        <div className="space-y-2">
          {eligibilityRules.map((rule, idx) => {
            const ans = eligAnswers[idx];
            return (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                  ans === "yes"
                    ? "bg-emerald-50/70 border-emerald-300"
                    : ans === "no"
                    ? "bg-amber-50/70 border-amber-300"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <span className="text-xs sm:text-sm font-medium text-slate-900">{rule}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEligAnswers((p) => ({ ...p, [idx]: "yes" }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border transition-colors ${
                      ans === "yes"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-700 border-slate-300 hover:border-emerald-400"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{language === "ta" ? "ஆம்" : "Yes"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEligAnswers((p) => ({ ...p, [idx]: "no" }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border transition-colors ${
                      ans === "no"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-white text-slate-700 border-slate-300 hover:border-rose-400"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{language === "ta" ? "இல்லை" : "No"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Required Documents Poll */}
      {requiredDocuments.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                {language === "ta"
                  ? "படி 2: தேவையான ஆவணங்கள் Poll (உள்ளதா என டிக் செய்யவும்)"
                  : "Step 2: Required Documents Poll (Do you have these?)"}
              </h3>
              <p className="text-[11px] text-slate-500">
                {answeredDocCount} / {requiredDocuments.length}{" "}
                {language === "ta" ? "ஆவணங்கள் சரிபார்க்கப்பட்டன" : "documents checked"}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {requiredDocuments.map((doc) => {
              const ans = docAnswers[doc.id];
              return (
                <div
                  key={doc.id}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                    ans === "yes"
                      ? "bg-blue-50/70 border-blue-300"
                      : ans === "no"
                      ? "bg-amber-50/70 border-amber-300"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {language === "ta" ? doc.name_ta : doc.name_en}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          doc.mandatory ? "bg-rose-100 text-rose-800" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {doc.mandatory ? (language === "ta" ? "கட்டாயம்" : "Mandatory") : "Optional"}
                      </span>
                    </div>
                    {(doc.description_en || doc.description_ta) && (
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {language === "ta" ? doc.description_ta || doc.description_en : doc.description_en}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDocAnswers((p) => ({ ...p, [doc.id]: "yes" }))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border transition-colors ${
                        ans === "yes"
                          ? "bg-[#0066CC] text-white border-[#0066CC]"
                          : "bg-white text-slate-700 border-slate-300 hover:border-blue-400"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{language === "ta" ? "உள்ளது" : "Have It"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocAnswers((p) => ({ ...p, [doc.id]: "no" }))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border transition-colors ${
                        ans === "no"
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-white text-slate-700 border-slate-300 hover:border-amber-400"
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{language === "ta" ? "இல்லை" : "Need Help"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Smart Poll Result & Free CSC Slot Guidance */}
      <div
        className={`rounded-2xl border p-5 space-y-3 ${
          hasEligNo || missingMandatoryDocs.length > 0
            ? "bg-amber-50 border-amber-300 text-amber-950"
            : allEligYes && allMandatoryDocsReady
            ? "bg-emerald-50 border-emerald-300 text-emerald-950"
            : "bg-blue-50 border-blue-200 text-slate-900"
        }`}
      >
        {hasEligNo || missingMandatoryDocs.length > 0 ? (
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-extrabold">
                {language === "ta"
                  ? "கவலை வேண்டாம்! விண்ணப்பிக்க CSC மையம் உங்களுக்கு வழிகாட்டும்"
                  : "Missing a Document or Need Eligibility Help? We've Got You Covered!"}
              </div>
              <p className="text-xs opacity-90">
                {language === "ta"
                  ? `${title}-க்கு விண்ணப்பிக்க சில ஆவணங்கள் இல்லை அல்லது தகுதியில் சந்தேகம் உள்ளதா? அருகிலுள்ள இலவச CSC மையத்தில் ஸ்லாட் முன்பதிவு செய்தால் ஆபரேட்டர் தேவையான சான்றிதழ்களைப் பெற உதவுவார்.`
                  : `Book a FREE nearby CSC Center slot for ${title}. A verified CSC operator will help you obtain missing prerequisite certificates and file your application accurately.`}
              </p>
            </div>
          </div>
        ) : allEligYes && allMandatoryDocsReady ? (
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-extrabold">
                {language === "ta"
                  ? "சிறப்பு! நீங்கள் விண்ணப்பிக்க 100% தயாராக உள்ளீர்கள்!"
                  : "Awesome! You are 100% Eligible & Documents Are Ready!"}
              </div>
              <p className="text-xs opacity-90">
                {language === "ta"
                  ? "உங்கள் தகுதி மற்றும் ஆவணங்கள் அனைத்தும் தயாராக உள்ளன! கீழே உள்ள பட்டனைத் தொட்டு அருகிலுள்ள CSC மையத்தில் இலவச ஆன்லைன் ஸ்லாட் முன்பதிவு செய்யுங்கள்."
                  : "Your eligibility and required documents are verified! Book your FREE nearby CSC Center slot directly below for fast assisted filing."}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 text-xs sm:text-sm">
            <CalendarCheck2 className="w-5 h-5 text-[#0066CC] shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">
                {language === "ta"
                  ? "மேலே உள்ள Poll-ல் உங்கள் தகுதி மற்றும் ஆவணங்களை டிக் செய்யவும் — அல்லது உடனே இலவச CSC ஸ்லாட் முன்பதிவு செய்யவும்"
                  : "Tick the Yes/No poll above or book a FREE nearby CSC Center slot right away"}
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {language === "ta"
                  ? "5 நிமிட இருக்கை லாக் • 100% இலவச ஆன்லைன் முன்பதிவு"
                  : "Instant 5-minute seat hold • 100% Free slot reservation"}
              </p>
            </div>
          </div>
        )}

        <div className="pt-1 flex flex-wrap items-center gap-3">
          {onBookCscClick ? (
            <button
              type="button"
              onClick={onBookCscClick}
              className="px-5 py-3 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2.5 shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <CalendarCheck2 className="w-4 h-4 text-[#FFB800] shrink-0" />
              <span>
                {language === "ta"
                  ? "அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு (இலவசம்)"
                  : "Book Free Nearby CSC Slot"}
              </span>
              <ArrowRight className="w-4 h-4 text-[#FFB800] shrink-0" />
            </button>
          ) : (
            <Link
              href={bookCscHref}
              className="px-5 py-3 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2.5 shadow-md hover:shadow-lg transition-all"
            >
              <CalendarCheck2 className="w-4 h-4 text-[#FFB800] shrink-0" />
              <span>
                {language === "ta"
                  ? "அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு (இலவசம்)"
                  : "Book Free Nearby CSC Slot"}
              </span>
              <ArrowRight className="w-4 h-4 text-[#FFB800] shrink-0" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
