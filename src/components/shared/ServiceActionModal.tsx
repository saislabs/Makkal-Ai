"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { GovernmentService } from "@/types/service";
import { CscSlotBookingWidget } from "./CscSlotBookingWidget";
import { PollReadinessChecker } from "./PollReadinessChecker";
import {
  ArrowRight,
  CalendarCheck2,
  FileCheck2,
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
  onClose: () => void;
}

export const ServiceActionModal: React.FC<ServiceActionModalProps> = ({
  service,
  isOpen,
  initialTab = "eligibility",
  language,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ServiceModalTab>(initialTab);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveTab(initialTab);
    setCheckedDocs({});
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
  const mandatoryDocs = docsList.filter((d) => d.mandatory);

  const readyMandatoryCount = mandatoryDocs.filter((d) => Boolean(checkedDocs[d.id])).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-action-modal-title"
    >
      <div className="bg-[#F8FAFC] w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Top Brand Header */}
        <div className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0066CC] text-white px-5 sm:px-7 py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>{language === "ta" ? service.department_ta : service.department_en}</span>
            </div>
            <h2 id="service-action-modal-title" className="text-lg sm:text-2xl font-extrabold leading-tight">
              {language === "ta" ? service.title_ta : service.title_en}
            </h2>
            <p className="text-xs text-blue-100/90">
              {language === "ta"
                ? "தகுதி சரிபார்ப்பு • தேவையான ஆவணங்கள் • அருகிலுள்ள CSC மையம் முன்பதிவு"
                : "Choose an action: Eligibility Check • Required Documents • Nearby CSC Slot Booking"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Clear Interactive Option Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-4 sm:px-7 bg-white border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("eligibility")}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
              activeTab === "eligibility"
                ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20"
                : "border-slate-200 hover:border-emerald-300 bg-white"
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                {language === "ta" ? "1. தகுதி சரிபார்ப்பு" : "1. Eligibility Check"}
              </div>
              <div className="text-[11px] text-slate-500">
                {language === "ta" ? "நீங்கள் தகுதியானவரா?" : "Check if you qualify"}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("documents")}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
              activeTab === "documents"
                ? "border-[#0066CC] bg-blue-50 ring-2 ring-[#0066CC]/20"
                : "border-slate-200 hover:border-blue-300 bg-white"
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#0066CC] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                {language === "ta" ? "2. தேவையான ஆவணங்கள்" : "2. Required Documents"}
              </div>
              <div className="text-[11px] text-slate-500">
                {docsList.length} {language === "ta" ? "ஆவணங்கள் பட்டியல்" : "checklist items"}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("booking")}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
              activeTab === "booking"
                ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                : "border-slate-200 hover:border-amber-300 bg-white"
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                {language === "ta" ? "3. CSC ஸ்லாட் முன்பதிவு" : "3. Nearby CSC Slot Booking"}
              </div>
              <div className="text-[11px] text-slate-500">
                {language === "ta" ? "ஆன்லைன் டிக்கெட் முன்பதிவு" : "Instant 5-min online booking"}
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

          {activeTab === "documents" && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {language === "ta" ? "தேவையான ஆவணங்கள் பட்டியல்" : "Document Readiness Checklist"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {readyMandatoryCount} / {mandatoryDocs.length}{" "}
                    {language === "ta" ? "கட்டாய ஆவணங்கள் தயார்" : "mandatory documents ready"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("booking")}
                  className="px-4 py-2 rounded-xl bg-[#FFB800] hover:bg-amber-400 text-[#050505] text-xs font-extrabold flex items-center gap-1.5"
                >
                  <CalendarCheck2 className="w-4 h-4" />
                  <span>{language === "ta" ? "அடுத்து: CSC ஸ்லாட் முன்பதிவு" : "Next: Book CSC Slot"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {docsList.map((doc) => {
                  const checked = Boolean(checkedDocs[doc.id]);
                  return (
                    <label
                      key={doc.id}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                        checked
                          ? "bg-blue-50 border-[#0066CC]"
                          : "bg-slate-50 border-slate-200 hover:border-blue-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setCheckedDocs((prev) => ({ ...prev, [doc.id]: e.target.checked }))
                        }
                        className="mt-1 w-4 h-4 accent-[#0066CC]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900">
                            {language === "ta" ? doc.name_ta : doc.name_en}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              doc.mandatory
                                ? "bg-rose-100 text-rose-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {doc.mandatory ? (language === "ta" ? "கட்டாயம்" : "Mandatory") : "Optional"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {language === "ta" ? doc.description_ta : doc.description_en}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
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
