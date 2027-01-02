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
  FileCheck2,
  HelpCircle,
  ShieldCheck,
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
  const isTa = language === "ta";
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

  const eligProgressPct = eligibilityRules.length
    ? Math.round((answeredEligCount / eligibilityRules.length) * 100)
    : 100;
  const docProgressPct = requiredDocuments.length
    ? Math.round((answeredDocCount / requiredDocuments.length) * 100)
    : 100;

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
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Eligibility Poll */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-[#0B2D55] text-sm sm:text-base leading-snug">
                {isTa
                  ? "1. தகுதிச் சரிபார்ப்பு (ஆம் / இல்லை)"
                  : "1. Eligibility Check Poll (Yes / No)"}
              </h3>
              <p className="text-[11px] text-slate-500">
                {answeredEligCount} / {eligibilityRules.length}{" "}
                {isTa ? "கேள்விகளுக்கு பதிலளிக்கப்பட்டது" : "criteria answered"}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
            {isTa ? "இலவச சோதனை" : "FREE Check"}
          </span>
        </div>

        {/* Visual Progress Bar */}
        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#16A36A] rounded-full transition-all duration-300"
            style={{ width: `${eligProgressPct}%` }}
          />
        </div>

        <div className="space-y-2.5">
          {eligibilityRules.map((rule, idx) => {
            const ans = eligAnswers[idx];
            return (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                  ans === "yes"
                    ? "bg-emerald-50/70 border-emerald-300"
                    : ans === "no"
                    ? "bg-amber-50/70 border-amber-300"
                    : "bg-[#F8FAFC] border-slate-200"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-white border border-slate-200 text-[10px] font-extrabold text-[#0B2D55] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#172B4D] leading-relaxed">
                    {rule}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setEligAnswers((p) => ({ ...p, [idx]: "yes" }))}
                    className={`min-h-[42px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border whitespace-nowrap transition-colors ${
                      ans === "yes"
                        ? "bg-[#16A36A] text-white border-[#16A36A] shadow-xs"
                        : "bg-white text-slate-700 border-slate-300 hover:border-emerald-400"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{isTa ? "ஆம்" : "Yes"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEligAnswers((p) => ({ ...p, [idx]: "no" }))}
                    className={`min-h-[42px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border whitespace-nowrap transition-colors ${
                      ans === "no"
                        ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                        : "bg-white text-slate-700 border-slate-300 hover:border-rose-400"
                    }`}
                  >
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>{isTa ? "இல்லை" : "No"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Required Documents Poll */}
      {requiredDocuments.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#1267C5] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-[#0B2D55] text-sm sm:text-base leading-snug">
                  {isTa
                    ? "2. தேவையான ஆவணங்கள் சரிபார்ப்பு (உள்ளதா?)"
                    : "2. Required Documents Check (Have It / Missing)"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {answeredDocCount} / {requiredDocuments.length}{" "}
                  {isTa ? "ஆவணங்கள் சரிபார்க்கப்பட்டன" : "documents checked"}
                </p>
              </div>
            </div>
          </div>

          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1267C5] rounded-full transition-all duration-300"
              style={{ width: `${docProgressPct}%` }}
            />
          </div>

          <div className="space-y-2.5">
            {requiredDocuments.map((doc) => {
              const ans = docAnswers[doc.id];
              return (
                <div
                  key={doc.id}
                  className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                    ans === "yes"
                      ? "bg-blue-50/70 border-blue-300"
                      : ans === "no"
                      ? "bg-amber-50/70 border-amber-300"
                      : "bg-[#F8FAFC] border-slate-200"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-[#172B4D]">
                        {isTa ? doc.name_ta : doc.name_en}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          doc.mandatory ? "bg-rose-100 text-rose-800" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {doc.mandatory ? (isTa ? "கட்டாயம்" : "Mandatory") : isTa ? "விருப்பம்" : "Optional"}
                      </span>
                    </div>
                    {(doc.description_en || doc.description_ta) && (
                      <div className="text-[11px] text-slate-600 mt-1">
                        {isTa ? doc.description_ta || doc.description_en : doc.description_en}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setDocAnswers((p) => ({ ...p, [doc.id]: "yes" }))}
                      className={`min-h-[40px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                        ans === "yes"
                          ? "bg-[#1267C5] text-white border-[#1267C5] shadow-xs"
                          : "bg-white text-slate-700 border-slate-300 hover:border-blue-400"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isTa ? "உள்ளது" : "Have It"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocAnswers((p) => ({ ...p, [doc.id]: "no" }))}
                      className={`min-h-[40px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                        ans === "no"
                          ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-300 hover:border-amber-400"
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{isTa ? "இல்லை" : "Need Help"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Smart Poll Result & Direct CSC Slot Booking */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 transition-colors ${
          hasEligNo || missingMandatoryDocs.length > 0
            ? "bg-amber-50 border-amber-300 text-amber-950"
            : allEligYes && allMandatoryDocsReady
            ? "bg-emerald-50 border-emerald-300 text-emerald-950"
            : "bg-[#EAF3FF] border-blue-200 text-[#0B2D55]"
        }`}
      >
        {hasEligNo || missingMandatoryDocs.length > 0 ? (
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-extrabold">
                {isTa
                  ? "ஆவணம் இல்லை என்றாலும் கவலை வேண்டாம் — CSC மையம் உதவும்!"
                  : "Missing a Document or Unsure? Book a Nearby CSC Slot!"}
              </div>
              <p className="text-xs opacity-90 leading-relaxed">
                {isTa
                  ? `${title}-க்கு சில ஆவணங்கள் இல்லை என்றாலும் அருகிலுள்ள இலவச CSC மையத்தில் ஸ்லாட் முன்பதிவு செய்தால் ஆபரேட்டர் தேவையான சான்றிதழ்களைப் பெற உதவுவார்.`
                  : `Book a FREE nearby CSC slot for ${title}. A verified CSC operator will help you prepare missing certificates and complete filing cleanly.`}
              </p>
            </div>
          </div>
        ) : allEligYes && allMandatoryDocsReady ? (
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-extrabold">
                {isTa
                  ? "சிறப்பு! நீங்கள் விண்ணப்பிக்க 100% தயாராக உள்ளீர்கள்!"
                  : "Ready to Apply! 100% Eligible & All Documents Checked"}
              </div>
              <p className="text-xs opacity-90 leading-relaxed">
                {isTa
                  ? "கீழே உள்ள பட்டனைத் தொட்டு 1) CSC மையம் → 2) தேதி & கவுண்டர் → 3) உங்கள் விவரங்களை உள்ளிட்டு முன்பதிவு செய்யுங்கள்."
                  : "Tap below to proceed directly to 1) Choose CSC Centre → 2) Pick Date & Desk → 3) Confirm Appointment."}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 text-xs sm:text-sm">
            <CalendarCheck2 className="w-5 h-5 text-[#1267C5] shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">
                {isTa
                  ? "தகுதி & ஆவணங்களைச் சரிபார்த்து நேரடியாக CSC ஸ்லாட் முன்பதிவு செய்யுங்கள்"
                  : "Verify Eligibility & Documents above or Book Free CSC Slot Directly"}
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {isTa
                  ? "5 நிமிட இருக்கை லாக் • 100% இலவச ஆன்லைன் முன்பதிவு"
                  : "5-minute temporary seat lock • Free online appointment booking"}
              </p>
            </div>
          </div>
        )}

        <div className="pt-1">
          {onBookCscClick ? (
            <button
              type="button"
              onClick={onBookCscClick}
              className="w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] active:scale-[0.98] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-md transition-all cursor-pointer"
            >
              <CalendarCheck2 className="w-4 h-4 text-[#FFB800] shrink-0" />
              <span>
                {isTa
                  ? "தொடர்க: அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு →"
                  : "Proceed to CSC Slot Booking →"}
              </span>
              <ArrowRight className="w-4 h-4 text-[#FFB800] shrink-0" />
            </button>
          ) : (
            <Link
              href={bookCscHref}
              className="w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] active:scale-[0.98] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-md transition-all"
            >
              <CalendarCheck2 className="w-4 h-4 text-[#FFB800] shrink-0" />
              <span>
                {isTa
                  ? "தொடர்க: அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு →"
                  : "Proceed to CSC Slot Booking →"}
              </span>
              <ArrowRight className="w-4 h-4 text-[#FFB800] shrink-0" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
