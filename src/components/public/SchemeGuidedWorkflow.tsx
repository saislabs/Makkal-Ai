"use client";

import React, { useMemo, useRef, useState } from "react";
import { GovernmentScheme, GovernmentService } from "@/types/service";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import { CscSlotBookingWidget } from "@/components/shared/CscSlotBookingWidget";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  FileCheck2,
  Gift,
  HelpCircle,
  IndianRupee,
  ListChecks,
  ShieldCheck,
  X,
} from "lucide-react";

type PollAnswer = "yes" | "no" | undefined;

interface SchemeGuidedWorkflowProps {
  scheme?: GovernmentScheme;
  service?: GovernmentService;
  language: "ta" | "en";
}

/**
 * Unified 4-Stage Guided Citizen Workflow for both Government Services & Welfare Schemes:
 * Stage 1: What eligibility criteria apply? (Rules list)
 * Stage 2: Interactive Eligibility Poll (Yes / No)
 * Stage 3: Required Documents Poll (Have It / Need Help)
 * Stage 4: Direct Smart CSC Slot Booking (Centre -> Date & Desk -> Citizen Details -> Submit)
 */
export const SchemeGuidedWorkflow: React.FC<SchemeGuidedWorkflowProps> = ({
  scheme,
  service,
  language,
}) => {
  const isTa = language === "ta";
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [eligAnswers, setEligAnswers] = useState<Record<number, PollAnswer>>({});
  const [docAnswers, setDocAnswers] = useState<Record<string, PollAnswer>>({});
  const sectionRef = useRef<HTMLElement>(null);

  const goToStage = (nextStage: 1 | 2 | 3 | 4) => {
    setStage(nextStage);
    if (typeof window !== "undefined" && sectionRef.current) {
      const top = sectionRef.current.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  };

  const targetService = useMemo(
    () => service || (scheme ? schemeToGovernmentService(scheme) : null),
    [service, scheme]
  );
  const isServiceMode = Boolean(service);

  const eligibilityRules = useMemo(() => {
    const raw = isTa
      ? targetService?.eligibility_ta?.length
        ? targetService.eligibility_ta
        : targetService?.eligibility_en || []
      : targetService?.eligibility_en?.length
      ? targetService.eligibility_en
      : targetService?.eligibility_ta || [];

    if (raw.length > 0) return raw;
    return [
      isTa
        ? "தமிழ்நாடு குடிமகன் / அதிகாரப்பூர்வ விதிகளுக்கு உட்பட்ட விண்ணப்பதாரர்"
        : "Tamil Nadu resident / applicant meeting official portal criteria",
    ];
  }, [isTa, targetService]);

  const docsList = useMemo(
    () => targetService?.required_documents || [],
    [targetService?.required_documents]
  );

  const answeredElig = eligibilityRules.filter((_, i) => eligAnswers[i] !== undefined).length;
  const answeredDocs = docsList.filter((d) => docAnswers[d.id] !== undefined).length;
  const hasEligNo = eligibilityRules.some((_, i) => eligAnswers[i] === "no");
  const missingDocs = docsList.filter((d) => d.mandatory && docAnswers[d.id] === "no");

  const stages = [
    { id: 1 as const, num: 1, en: "Eligibility Info", ta: "தகுதி விதிகள்" },
    { id: 2 as const, num: 2, en: "Eligibility Poll", ta: "தகுதிச் சோதனை" },
    { id: 3 as const, num: 3, en: "Documents Check", ta: "ஆவணச் சரிபார்ப்பு" },
    { id: 4 as const, num: 4, en: "CSC Slot Booking", ta: "CSC முன்பதிவு" },
  ];

  const activePct = Math.round((stage / stages.length) * 100);

  if (!targetService) return null;

  return (
    <section
      ref={sectionRef}
      id={isServiceMode ? "service-workflow" : "scheme-workflow"}
      aria-label={
        isTa
          ? "சேவை & திட்ட வழிகாட்டுதல் படிநிலைகள்"
          : "Guided Eligibility, Documents & CSC Booking Flow"
      }
      className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden"
    >
      {/* Top Guided Header & Mobile-Friendly 4-Step Progress */}
      <div className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#1267C5] text-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB800] text-[#050505] text-[11px] font-extrabold uppercase tracking-wider">
            <Gift className="w-3.5 h-3.5" />
            <span>
              {isTa
                ? `படி ${stage} / 4 • ${stages[stage - 1].ta}`
                : `Step ${stage} of 4 • ${stages[stage - 1].en}`}
            </span>
          </div>
          <span className="text-xs font-bold text-blue-100">
            {activePct}% {isTa ? "நிறைவு" : "Flow Progress"}
          </span>
        </div>

        {/* Animated Progress Track */}
        <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#FFB800] rounded-full transition-all duration-300"
            style={{ width: `${activePct}%` }}
          />
        </div>

        {/* 4 Interactive Stage Tabs */}
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-2">
          {stages.map((st) => {
            const active = stage === st.id;
            const passed = stage > st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goToStage(st.id)}
                className={`min-h-[44px] p-2.5 rounded-xl text-left text-xs font-bold transition-all active:scale-95 border flex items-center gap-2 ${
                  active
                    ? "bg-white text-[#0B2D55] border-white shadow-md"
                    : passed
                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40 hover:bg-emerald-500/30"
                    : "bg-white/10 text-blue-100 border-white/15 hover:bg-white/20"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                    active
                      ? "bg-[#1267C5] text-white"
                      : passed
                      ? "bg-emerald-500 text-white"
                      : "bg-white/15 text-white"
                  }`}
                >
                  {passed ? <Check className="w-3.5 h-3.5" /> : st.num}
                </span>
                <span className="leading-snug line-clamp-2">{isTa ? st.ta : st.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Content Body */}
      <div className="p-4 sm:p-6 bg-[#F8FAFC]">
        {/* STAGE 1: Enna Enna Eligibility Irrukku */}
        {stage === 1 && (
          <div key="sch-stage-1" className="space-y-4 animate-fade-up">
            {scheme ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <Gift className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm space-y-0.5">
                  <div className="font-extrabold text-amber-950">
                    {isTa ? "திட்டத்தின் முக்கியப் பயன்" : "Key Scheme Benefit"}
                  </div>
                  <div className="font-bold text-[#0B2D55]">
                    {isTa ? scheme.benefit_ta : scheme.benefit_en}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#EAF3FF]/80 border border-blue-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <IndianRupee className="w-5 h-5 text-[#00529B] shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm space-y-0.5">
                    <div className="font-extrabold text-[#0B2D55]">
                      {isTa ? "அரசு கட்டணம் & வழங்கும் காலம்" : "Statutory Fee & Processing Time"}
                    </div>
                    <div className="font-bold text-[#00529B]">
                      {isTa ? targetService.fee_ta : targetService.fee_en} •{" "}
                      {isTa ? targetService.processing_time_ta : targetService.processing_time_en}
                    </div>
                  </div>
                </div>
                {(targetService.age_criteria || targetService.income_criteria) && (
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    {targetService.age_criteria && (
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[#0B2D55]">
                        Age: {targetService.age_criteria}
                      </span>
                    )}
                    {targetService.income_criteria && (
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[#0B2D55]">
                        Income: {targetService.income_criteria}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-[#0B2D55]">
                <ListChecks className="w-5 h-5 text-[#16A36A] shrink-0" />
                <span>
                  {isTa
                    ? isServiceMode
                      ? "இச்சேவைக்கு என்னென்ன தகுதிகள் இருக்க வேண்டும்?"
                      : "இத்திட்டத்திற்கு என்னென்ன தகுதிகள் இருக்க வேண்டும்?"
                    : isServiceMode
                    ? "What Eligibility Criteria Apply to This Service?"
                    : "What Eligibility Criteria Apply to This Scheme?"}
                </span>
              </div>

              <ul className="space-y-2.5">
                {eligibilityRules.map((rule, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200/80 flex items-start gap-3 text-xs sm:text-sm text-[#172B4D]"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#0B2D55] text-[#FFB800] text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-medium leading-relaxed">{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => goToStage(2)}
                className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] active:scale-[0.98] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <ShieldCheck className="w-4 h-4 text-[#FFB800]" />
                <span>
                  {isTa
                    ? "அடுத்து: தகுதிச் சோதனை தொடங்கு →"
                    : "Next: Check Eligibility via Poll →"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: Interactive Eligibility Poll */}
        {stage === 2 && (
          <div key="sch-stage-2" className="space-y-4 animate-fade-up">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#0B2D55]">
                    {isTa
                      ? "உங்கள் தகுதியைச் சரிபார்க்கவும் (ஆம் / இல்லை)"
                      : "Eligibility Self-Check Poll (Tick Yes or No)"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {answeredElig} / {eligibilityRules.length}{" "}
                    {isTa ? "கேள்விகளுக்குப் பதிலளிக்கப்பட்டது" : "rules answered"}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {eligibilityRules.map((rule, idx) => {
                  const ans = eligAnswers[idx];
                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        ans === "yes"
                          ? "bg-emerald-50/70 border-emerald-300"
                          : ans === "no"
                          ? "bg-amber-50/70 border-amber-300"
                          : "bg-[#F8FAFC] border-slate-200"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#0B2D55] text-[#FFB800] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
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
                          className={`min-h-[42px] sm:min-h-[36px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border whitespace-nowrap transition-colors ${
                            ans === "yes"
                              ? "bg-[#16A36A] text-white border-[#16A36A]"
                              : "bg-white text-slate-700 border-slate-300 hover:border-emerald-400"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{isTa ? "ஆம்" : "Yes"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEligAnswers((p) => ({ ...p, [idx]: "no" }))}
                          className={`min-h-[42px] sm:min-h-[36px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border whitespace-nowrap transition-colors ${
                            ans === "no"
                              ? "bg-rose-600 text-white border-rose-600"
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

              {hasEligNo && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    {isTa
                      ? "சில தகுதி நிபந்தனைகளில் சந்தேகம் இருந்தாலும், அடுத்த படியில் ஆவணங்களைச் சரிபார்த்து CSC மைய ஆபரேட்டரிடம் நேரடி ஆலோசனை பெறலாம்."
                      : "Even if you selected No for any criterion, continue to check documents and consult an approved CSC operator."}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => goToStage(1)}
                className="min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isTa ? "விதிகளுக்குத் திரும்பு" : "Back to Rules"}</span>
              </button>

              <button
                type="button"
                onClick={() => goToStage(3)}
                className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] active:scale-[0.98] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <FileCheck2 className="w-4 h-4 text-[#FFB800]" />
                <span>
                  {isTa ? "அடுத்து: தேவையான ஆவணங்கள் சரிபார்ப்பு →" : "Next: Required Documents Check →"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: Required Documents Poll */}
        {stage === 3 && (
          <div key="sch-stage-3" className="space-y-4 animate-fade-up">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#0B2D55]">
                  {isTa
                    ? "தேவையான ஆவணங்கள் சரிபார்ப்பு (உங்களிடம் உள்ளதா எனத் தேர்ந்தெடுக்கவும்)"
                    : "Required Documents Readiness Check"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {docsList.length > 0
                    ? `${answeredDocs} / ${docsList.length} ${
                        isTa ? "ஆவணங்கள் சரிபார்க்கப்பட்டன" : "documents verified"
                      }`
                    : isTa
                    ? "சிறப்பு காகித ஆவணங்கள் கட்டாயமில்லை"
                    : "No special paper documents mandatory"}
                </p>
              </div>

              {docsList.length > 0 ? (
                <div className="space-y-2.5">
                  {docsList.map((doc, idx) => {
                    const ans = docAnswers[doc.id];
                    return (
                      <div
                        key={doc.id}
                        className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          ans === "yes"
                            ? "bg-blue-50/70 border-blue-300"
                            : ans === "no"
                            ? "bg-amber-50/70 border-amber-300"
                            : "bg-[#F8FAFC] border-slate-200"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-[#00529B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold text-[#172B4D]">
                                {isTa ? doc.name_ta : doc.name_en}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  doc.mandatory
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {doc.mandatory ? (isTa ? "கட்டாயம்" : "Mandatory") : "Optional"}
                              </span>
                            </div>
                            {(doc.description_en || doc.description_ta) && (
                              <p className="text-[11px] text-slate-600 mt-1">
                                {isTa ? doc.description_ta || doc.description_en : doc.description_en}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => setDocAnswers((p) => ({ ...p, [doc.id]: "yes" }))}
                            className={`min-h-[40px] sm:min-h-[36px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                              ans === "yes"
                                ? "bg-[#1267C5] text-white border-[#1267C5]"
                                : "bg-white text-slate-700 border-slate-300 hover:border-blue-400"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isTa ? "உள்ளது" : "Have It"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocAnswers((p) => ({ ...p, [doc.id]: "no" }))}
                            className={`min-h-[40px] sm:min-h-[36px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                              ans === "no"
                                ? "bg-amber-600 text-white border-amber-600"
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
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
                  <span>
                    {isTa
                      ? "ஆதார் எண் அல்லது அடிப்படை விவரங்களுடன் நேரடியாக CSC மையத்தில் விண்ணப்பிக்கலாம்."
                      : "You can proceed directly with basic Aadhaar / school details at the CSC counter."}
                  </span>
                </div>
              )}

              {missingDocs.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                  {isTa
                    ? `${missingDocs.length} ஆவணம் இல்லாவிட்டாலும், அருகிலுள்ள CSC மையம் அதைப் பெற உங்களுக்கு உதவும்.`
                    : `${missingDocs.length} document(s) marked missing — book a CSC slot to get help obtaining them first.`}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => goToStage(2)}
                className="min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isTa ? "தகுதிச் சோதனை" : "Back to Poll"}</span>
              </button>

              <button
                type="button"
                onClick={() => goToStage(4)}
                className="flex-1 sm:flex-initial min-h-[46px] px-6 py-3 rounded-xl bg-[#FFB800] hover:bg-amber-400 active:scale-[0.98] text-[#0B2D55] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>
                  {isTa
                    ? "அடுத்து: CSC ஸ்லாட் முன்பதிவு →"
                    : "Proceed to CSC Slot Booking →"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STAGE 4: Full CSC Slot Booking Widget Pre-Selected for This Service / Scheme */}
        {stage === 4 && (
          <div key="sch-stage-4" className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="text-xs sm:text-sm font-extrabold text-[#0B2D55]">
                {isTa
                  ? `CSC ஸ்லாட் முன்பதிவு: ${targetService.title_ta}`
                  : `Book Free CSC Slot for ${targetService.title_en}`}
              </div>
              <button
                type="button"
                onClick={() => goToStage(3)}
                className="text-xs font-bold text-[#1267C5] hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isTa ? "ஆவணச் சரிபார்ப்புக்குத் திரும்பு" : "Back to Documents"}</span>
              </button>
            </div>
            <CscSlotBookingWidget initialService={targetService} compact />
          </div>
        )}
      </div>
    </section>
  );
};
