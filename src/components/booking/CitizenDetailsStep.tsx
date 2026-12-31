"use client";

import React from "react";
import { GovernmentService } from "@/types/service";
import { PublicCscCenter } from "@/types/csc";
import {
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";

interface CitizenDetailsStepProps {
  service: GovernmentService | null;
  center: PublicCscCenter | null;
  bookingDate: string;
  selectedSlot: { timeSlot: string; seatLabel: string } | null;
  customerName: string;
  customerPhone: string;
  customerNotes: string;
  checkedDocs: Record<string, boolean>;
  consentAccepted: boolean;
  language: "ta" | "en";
  onChangeName: (v: string) => void;
  onChangePhone: (v: string) => void;
  onChangeNotes: (v: string) => void;
  onToggleDoc: (docId: string, val: boolean) => void;
  onToggleConsent: (val: boolean) => void;
  onContinueToReview: () => void;
  onBack: () => void;
}

export const CitizenDetailsStep: React.FC<CitizenDetailsStepProps> = ({
  service,
  center,
  bookingDate,
  selectedSlot,
  customerName,
  customerPhone,
  customerNotes,
  checkedDocs,
  consentAccepted,
  language,
  onChangeName,
  onChangePhone,
  onChangeNotes,
  onToggleDoc,
  onToggleConsent,
  onContinueToReview,
  onBack,
}) => {
  const isTa = language === "ta";
  const docs = service?.required_documents || [];
  const mandatoryDocs = docs.filter((d) => d.mandatory);
  const readyCount = mandatoryDocs.filter((d) => Boolean(checkedDocs[d.id])).length;

  const isPhoneValid = /^[6-9]\d{9}$/.test(customerPhone.trim());
  const isNameValid = customerName.trim().length >= 2;
  const canContinue = isNameValid && isPhoneValid && consentAccepted && Boolean(selectedSlot);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canContinue) onContinueToReview();
      }}
      className="space-y-5"
    >
      {/* Selected Slot Read-Only Summary */}
      <div className="p-4 rounded-2xl bg-[#EAF3FF] border border-[#1267C5]/25 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="text-[10px] font-bold text-slate-500">{isTa ? "சேவை" : "Service"}</div>
          <div className="font-extrabold text-[#0B2D55] mt-0.5 truncate">
            {service ? (isTa ? service.title_ta : service.title_en) : "-"}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-slate-500">{isTa ? "மையம்" : "CSC Centre"}</div>
          <div className="font-bold text-[#172B4D] mt-0.5 truncate">{center?.centerName || "-"}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-slate-500">{isTa ? "தேதி & நேரம்" : "Date & Time"}</div>
          <div className="font-extrabold text-[#172B4D] mt-0.5">
            {bookingDate} • {selectedSlot?.timeSlot || "-"}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-slate-500">{isTa ? "கவுண்டர்" : "Desk"}</div>
          <div className="font-extrabold text-[#1267C5] mt-0.5">{selectedSlot?.seatLabel || "-"}</div>
        </div>
      </div>

      {/* Citizen Form Fields */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B2D55]">
          <User className="w-4 h-4 text-[#1267C5]" />
          <span>{isTa ? "குடிமகன் விவரங்கள்" : "Citizen Information"}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="citizen-full-name" className="block text-xs font-bold text-[#172B4D] mb-1.5">
              {isTa ? "முழுப் பெயர் *" : "Citizen Full Name *"}
            </label>
            <input
              id="citizen-full-name"
              type="text"
              required
              minLength={2}
              value={customerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="e.g. Karthik Raja"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
            />
            {customerName.length > 0 && !isNameValid && (
              <p className="text-[11px] text-[#DC4545] mt-1 font-semibold">
                {isTa ? "குறைந்தது 2 எழுத்துகள் தேவை." : "Enter at least 2 characters."}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="citizen-mobile" className="block text-xs font-bold text-[#172B4D] mb-1.5">
              {isTa ? "10 இலக்க மொபைல் எண் *" : "10-Digit Indian Mobile Number *"}
            </label>
            <input
              id="citizen-mobile"
              type="tel"
              required
              maxLength={10}
              value={customerPhone}
              onChange={(e) => onChangePhone(e.target.value.replace(/\D/g, ""))}
              placeholder="e.g. 9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
            />
            {customerPhone.length > 0 && !isPhoneValid && (
              <p className="text-[11px] text-[#DC4545] mt-1 font-semibold">
                {isTa
                  ? "சரியான 10 இலக்க இந்திய மொபைல் எண்ணை உள்ளிடவும் (6-9 இல் தொடங்க வேண்டும்)."
                  : "Enter a valid 10-digit Indian mobile number starting with 6-9."}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="citizen-notes" className="block text-xs font-bold text-[#172B4D] mb-1.5">
            {isTa ? "கூடுதல் குறிப்பு (விருப்பம்)" : "Optional Notes for CSC Operator"}
          </label>
          <input
            id="citizen-notes"
            type="text"
            maxLength={250}
            value={customerNotes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder={
              isTa
                ? "எ.கா. பழைய ரேஷன் கார்டு & முகவரிச் சான்று தயாராக உள்ளது"
                : "e.g. Originals ready, visiting with parent"
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
          />
        </div>

        {/* Zero Sensitive PII Notice */}
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-[11px] text-emerald-900">
          <Lock className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
          <span>
            {isTa
              ? "பாதுகாப்பு: நாங்கள் ஆதார் எண், பான் எண், OTP அல்லது ஆவணப் பதிவேற்றம் எதையும் இங்கே கேட்பதில்லை. உங்கள் அசல் ஆவணங்களை நேரடியாக CSC மையத்தில் காட்டினால் போதும்."
              : "Privacy Protected: We never ask for Aadhaar numbers, OTPs, or document uploads online. Simply carry your originals to the CSC counter."}
          </span>
        </div>
      </div>

      {/* Documents Ready Self-Checklist (no upload required) */}
      {docs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#0B2D55]">
              <FileCheck2 className="w-4 h-4 text-[#1267C5]" />
              <span>
                {isTa
                  ? "ஆவணங்கள் தயார் சரிபார்ப்பு (பதிவேற்றம் தேவையில்லை)"
                  : "Documents Ready Checklist (No Upload Required)"}
              </span>
            </div>
            <span className="text-[11px] font-bold text-[#16A36A]">
              {readyCount} / {mandatoryDocs.length} {isTa ? "கட்டாய ஆவணங்கள் தயார்" : "mandatory ticked"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {docs.map((doc) => {
              const checked = Boolean(checkedDocs[doc.id]);
              return (
                <label
                  key={doc.id}
                  className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 transition-colors text-xs ${
                    checked
                      ? "bg-[#EAF3FF]/70 border-[#1267C5]"
                      : "bg-slate-50 border-slate-200 hover:border-[#008CFF]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onToggleDoc(doc.id, e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#1267C5]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[#172B4D]">
                      {isTa ? doc.name_ta : doc.name_en}
                    </div>
                    <div className="text-[10px] font-semibold mt-0.5">
                      <span className={doc.mandatory ? "text-[#DC4545]" : "text-slate-500"}>
                        {doc.mandatory
                          ? isTa
                            ? "கட்டாய ஆவணம்"
                            : "Mandatory Original"
                          : isTa
                          ? "விருப்ப ஆவணம்"
                          : "Optional"}
                      </span>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Explicit Consent */}
      <label className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3 cursor-pointer text-xs text-[#172B4D]">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => onToggleConsent(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-[#1267C5]"
        />
        <span className="leading-relaxed">
          {isTa
            ? "தேர்ந்தெடுக்கப்பட்ட CSC மையத்திற்கு எனது பெயர், மொபைல் எண் மற்றும் அப்பாயின்ட்மென்ட் விவரங்களை முன்பதிவு ஒப்புதலுக்காகப் பகிர சம்மதிக்கிறேன்."
            : "I consent to share my name, mobile number, and selected slot details with this verified CSC centre to process my appointment."}
        </span>
      </label>

      {/* Step Footer Navigation */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          ← {isTa ? "ஸ்லாட்டிற்குத் திரும்பு" : "Back to Date & Desk"}
        </button>

        <button
          type="submit"
          disabled={!canContinue}
          className="px-5 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-[#FFB800]" />
          <span>{isTa ? "அடுத்து: விவரங்களைச் சரிபார்க்க →" : "Review & Confirm →"}</span>
        </button>
      </div>
    </form>
  );
};
