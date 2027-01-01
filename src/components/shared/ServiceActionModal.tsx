"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { GovernmentService } from "@/types/service";
import { CscSlotBookingWidget } from "./CscSlotBookingWidget";
import { PollReadinessChecker } from "./PollReadinessChecker";
import {
  ArrowRight,
  CalendarCheck2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

export type ServiceModalTab = "eligibility" | "documents" | "booking";

interface ServiceActionModalProps {
  service: GovernmentService | null;
  isOpen: boolean;
  initialTab?: ServiceModalTab;
  language: "ta" | "en";
  switchableServices?: GovernmentService[];
  onSwitchService?: (svc: GovernmentService) => void;
  onClose: () => void;
}

export const ServiceActionModal: React.FC<ServiceActionModalProps> = ({
  service,
  isOpen,
  initialTab = "eligibility",
  language,
  switchableServices,
  onSwitchService,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"eligibility" | "booking">(
    initialTab === "booking" ? "booking" : "eligibility"
  );

  useEffect(() => {
    setActiveTab(initialTab === "booking" ? "booking" : "eligibility");
  }, [service?.slug, initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !service) return null;

  const eligibilityList =
    language === "ta" && service.eligibility_ta?.length
      ? service.eligibility_ta
      : service.eligibility_en || [];

  const docsList = service.required_documents || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-action-modal-title"
    >
      <div className="bg-[#F4F8FD] w-full sm:max-w-[900px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] rounded-none sm:rounded-2xl shadow-2xl border-0 sm:border sm:border-slate-200 overflow-hidden my-auto flex flex-col animate-scale-in">
        {/* Top Brand Header */}
        <div className="bg-gradient-to-r from-[#07152D] via-[#0E2954] to-[#0066CC] text-white px-5 sm:px-7 py-4 sm:py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === "ta" ? service.department_ta : service.department_en}</span>
            </div>
            <h2 id="service-action-modal-title" className="text-xl sm:text-2xl font-extrabold leading-snug">
              {language === "ta" ? service.title_ta : service.title_en}
            </h2>
            <p className="text-sm text-blue-100/95">
              {language === "ta"
                ? "படி 1: தகுதி & ஆவணப் பட்டியல் சரிபார்ப்பு • படி 2: அருகிலுள்ள CSC மையம் முன்பதிவு"
                : "Step 1: Eligibility & Documents Poll • Step 2: Nearby CSC Slot Booking"}
            </p>
            {switchableServices && switchableServices.length > 1 && onSwitchService && (
              <div className="pt-2">
                <select
                  aria-label={language === "ta" ? "பிரிவில் உள்ள சேவையைத் தேர்ந்தெடு" : "Switch service in category"}
                  value={service.slug}
                  onChange={(e) => {
                    const found = switchableServices.find((s) => s.slug === e.target.value);
                    if (found) onSwitchService(found);
                  }}
                  className="w-full sm:w-auto sm:min-w-[320px] max-w-full min-h-[48px] px-4 rounded-xl bg-white text-[#172B4D] border border-white/40 text-base font-bold outline-none focus:ring-4 focus:ring-amber-300/50"
                >
                  {switchableServices.map((s) => (
                    <option key={s.slug} value={s.slug} className="text-slate-900 bg-white">
                      {language === "ta" ? s.title_ta : s.title_en}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2 Clear Interactive Option Cards: 1. Eligibility & Docs Poll, 2. Book CSC */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 p-3 sm:px-7 sm:py-4 bg-white border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("eligibility")}
            className={`min-h-[52px] p-3 sm:p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
              activeTab === "eligibility"
                ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20"
                : "border-slate-200 hover:border-emerald-300 bg-white"
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#172B4D] leading-snug line-clamp-2">
                {language === "ta" ? "1. தகுதி & ஆவணங்கள்" : "1. Eligibility & Docs"}
              </div>
              <div className="hidden sm:block text-xs text-slate-600 leading-snug mt-0.5">
                {language === "ta"
                  ? `தகுதி & ${docsList.length} ஆவணச் சரிபார்ப்பு`
                  : `Check criteria & ${docsList.length} document poll`}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("booking")}
            className={`min-h-[52px] p-3 sm:p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
              activeTab === "booking"
                ? "border-[#0066CC] bg-[#EAF3FF] ring-2 ring-[#0066CC]/20"
                : "border-slate-200 hover:border-[#0066CC]/50 bg-white"
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#172B4D] leading-snug line-clamp-2">
                {language === "ta" ? "2. CSC ஸ்லாட் முன்பதிவு" : "2. Book CSC"}
              </div>
              <div className="hidden sm:block text-xs text-slate-600 leading-snug mt-0.5">
                {language === "ta" ? "5 நிமிட ஆன்லைன் முன்பதிவு" : "Instant 5-min online booking"}
              </div>
            </div>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="p-4 sm:p-7 overflow-y-auto flex-1 space-y-5">
          {activeTab === "eligibility" && (
            <div className="space-y-4">
              {(service.age_criteria || service.income_criteria) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {service.age_criteria && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                      <strong>Age Criteria:</strong> {service.age_criteria}
                    </div>
                  )}
                  {service.income_criteria && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                      <strong>Income Criteria:</strong> {service.income_criteria}
                    </div>
                  )}
                </div>
              )}
              <PollReadinessChecker
                title={language === "ta" ? service.title_ta : service.title_en}
                eligibilityRules={eligibilityList}
                requiredDocuments={docsList}
                officialUrl={service.official_url}
                language={language}
                onBookCscClick={() => setActiveTab("booking")}
              />
            </div>
          )}

          {activeTab === "booking" && (
            <CscSlotBookingWidget initialService={service} compact />
          )}
        </div>

        {/* Footer link to full step-by-step page */}
        <div className="px-5 sm:px-7 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            {language === "ta"
              ? `செயலாக்க நேரம்: ${service.processing_time_ta}`
              : `Estimated Processing Time: ${service.processing_time_en}`}
          </span>
          <Link
            href={
              service.service_type === "scheme"
                ? `/schemes/${service.slug}`
                : `/services/${service.slug}`
            }
            onClick={onClose}
            className="text-xs font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
          >
            <span>{language === "ta" ? "முழு வழிகாட்டுதல் பக்கம் பார்க்க" : "Open Full Step-by-Step Guide"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
