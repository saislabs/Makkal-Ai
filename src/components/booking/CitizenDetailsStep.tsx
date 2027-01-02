"use client";

import React from "react";
import { GovernmentService } from "@/types/service";
import { PublicCscCenter } from "@/types/csc";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { FormField, FormSection } from "@/components/shared/FormField";
import {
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
  checkedDocs?: Record<string, boolean>;
  consentAccepted: boolean;
  language: "ta" | "en";
  onChangeName: (v: string) => void;
  onChangePhone: (v: string) => void;
  onChangeNotes: (v: string) => void;
  onToggleDoc?: (docId: string, val: boolean) => void;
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
  consentAccepted,
  language,
  onChangeName,
  onChangePhone,
  onChangeNotes,
  onToggleConsent,
  onContinueToReview,
  onBack,
}) => {
  const isTa = language === "ta";

  const isPhoneValid = /^[6-9]\d{9}$/.test(customerPhone.trim());
  const isNameValid = customerName.trim().length >= 2;
  const canContinue = isNameValid && isPhoneValid && consentAccepted && Boolean(selectedSlot);

  return (
    <form
      id="csc-citizen-details-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (canContinue) onContinueToReview();
      }}
      className="space-y-6"
    >
      {/* Selected Slot Read-Only Summary */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#EAF3FF] border border-[#0066CC]/25 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
        <div>
          <div className="text-xs font-bold text-slate-500">{isTa ? "சேவை" : "Service"}</div>
          <div className="font-extrabold text-[#07152D] mt-0.5 truncate">
            {service ? (isTa ? service.title_ta : service.title_en) : "-"}
          </div>
        </div>
        <div>
          <div className="text-xs font-bold text-slate-500">{isTa ? "மையம்" : "CSC Centre"}</div>
          <div className="font-bold text-[#172B4D] mt-0.5 truncate">{center?.centerName || "-"}</div>
        </div>
        <div>
          <div className="text-xs font-bold text-slate-500">{isTa ? "தேதி & நேரம்" : "Date & Time"}</div>
          <div className="font-extrabold text-[#172B4D] mt-0.5">
            {bookingDate} • {selectedSlot?.timeSlot || "-"}
          </div>
        </div>
        <div>
          <div className="text-xs font-bold text-slate-500">{isTa ? "கவுண்டர்" : "Desk"}</div>
          <div className="font-extrabold text-[#0066CC] mt-0.5">{selectedSlot?.seatLabel || "-"}</div>
        </div>
      </div>

      {/* Citizen Form Fields */}
      <FormSection
        title={isTa ? "குடிமகன் விவரங்கள்" : "Citizen Information"}
        description={
          isTa
            ? "ஆதார் / ரேஷன் கார்டில் உள்ளவாறு உங்கள் பெயர் மற்றும் மொபைல் எண்ணை உள்ளிடவும்."
            : "Provide your name and mobile number accurately for slot confirmation."
        }
        icon={<User className="w-5 h-5 text-[#0066CC]" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <FormField
            label={isTa ? "முழுப் பெயர்" : "Citizen Full Name"}
            htmlFor="citizen-full-name"
            required
            hint={isTa ? "சான்றிதழில் உள்ள பெயர்" : "As printed on your Aadhaar / Certificate"}
            error={
              customerName.length > 0 && !isNameValid
                ? isTa
                  ? "குறைந்தது 2 எழுத்துகள் தேவை."
                  : "Enter at least 2 characters."
                : undefined
            }
          >
            <Input
              id="citizen-full-name"
              type="text"
              required
              minLength={2}
              value={customerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder={isTa ? "உங்கள் முழுப் பெயரை உள்ளிடவும்" : "Enter your full name"}
            />
          </FormField>

          <FormField
            label={isTa ? "10 இலக்க மொபைல் எண்" : "10-Digit Indian Mobile Number"}
            htmlFor="citizen-mobile"
            required
            hint={isTa ? "டிக்கெட் நிலை & அறிவிப்புகளுக்கு" : "Ticket updates & status tracking"}
            error={
              customerPhone.length > 0 && !isPhoneValid
                ? isTa
                  ? "சரியான 10 இலக்க இந்திய மொபைல் எண்ணை உள்ளிடவும் (6-9 இல் தொடங்க வேண்டும்)."
                  : "Enter a valid 10-digit Indian mobile number starting with 6-9."
                : undefined
            }
          >
            <Input
              id="citizen-mobile"
              type="tel"
              required
              maxLength={10}
              value={customerPhone}
              onChange={(e) => onChangePhone(e.target.value.replace(/\D/g, ""))}
              placeholder={isTa ? "10 இலக்க மொபைல் எண்" : "Enter 10-digit mobile number"}
            />
          </FormField>
        </div>

        <FormField
          label={isTa ? "கூடுதல் குறிப்பு (விருப்பம்)" : "Optional Notes for CSC Operator"}
          htmlFor="citizen-notes"
        >
          <Input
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
          />
        </FormField>

        {/* Zero Sensitive PII Notice */}
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-sm text-emerald-900">
          <Lock className="w-5 h-5 text-[#16A36A] shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            {isTa
              ? "பாதுகாப்பு: நாங்கள் ஆதார் எண், பான் எண், OTP அல்லது ஆவணப் பதிவேற்றம் எதையும் இங்கே கேட்பதில்லை. உங்கள் அசல் ஆவணங்களை நேரடியாக CSC மையத்தில் காட்டினால் போதும்."
              : "Privacy Protected: We never ask for Aadhaar numbers, OTPs, or document uploads online. Simply carry your originals to the CSC counter."}
          </span>
        </div>
      </FormSection>

      {/* Explicit Consent */}
      <label className="p-5 rounded-2xl bg-white border border-slate-200 flex items-start gap-3.5 cursor-pointer text-sm text-[#172B4D] hover:border-[#0066CC]/50 transition-colors">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => onToggleConsent(e.target.checked)}
          className="mt-0.5 w-5 h-5 accent-[#0066CC] shrink-0"
        />
        <span className="leading-relaxed">
          {isTa
            ? "தேர்ந்தெடுக்கப்பட்ட CSC மையத்திற்கு எனது பெயர், மொபைல் எண் மற்றும் அப்பாயின்ட்மென்ட் விவரங்களை முன்பதிவு ஒப்புதலுக்காகப் பகிர சம்மதிக்கிறேன்."
            : "I consent to share my name, mobile number, and selected slot details with this verified CSC centre to process my appointment."}
        </span>
      </label>

      {/* Step Footer Navigation */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
        <Button type="button" variant="outline" onClick={onBack} className="w-full sm:w-auto">
          ← {isTa ? "ஸ்லாட்டிற்குத் திரும்பு" : "Back to Date & Desk"}
        </Button>

        <Button
          type="submit"
          disabled={!canContinue}
          className="w-full sm:w-auto gap-2"
        >
          <ShieldCheck className="w-5 h-5 text-[#FFB800]" />
          <span>{isTa ? "அடுத்து: விவரங்களைச் சரிபார்க்க →" : "Review & Confirm →"}</span>
        </Button>
      </div>
    </form>
  );
};
