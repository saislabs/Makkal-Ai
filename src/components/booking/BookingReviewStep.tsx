"use client";

import React, { useState } from "react";
import { PublicCscCenter } from "@/types/csc";
import { GovernmentService } from "@/types/service";
import {
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Edit3,
  FileCheck2,
  IndianRupee,
  ShieldAlert,
  User,
} from "lucide-react";

interface BookingReviewStepProps {
  service: GovernmentService | null;
  center: PublicCscCenter | null;
  bookingDate: string;
  selectedSlot: { timeSlot: string; seatLabel: string } | null;
  customerName: string;
  customerPhone: string;
  customerNotes: string;
  checkedDocs: Record<string, boolean>;
  submitting: boolean;
  errorMsg: string;
  language: "ta" | "en";
  onEditStep: (step: number) => void;
  onConfirmBooking: () => void;
  onBack: () => void;
}

export const BookingReviewStep: React.FC<BookingReviewStepProps> = ({
  service,
  center,
  bookingDate,
  selectedSlot,
  customerName,
  customerPhone,
  customerNotes,
  checkedDocs,
  submitting,
  errorMsg,
  language,
  onEditStep,
  onConfirmBooking,
  onBack,
}) => {
  const isTa = language === "ta";
  const [explicitConfirm, setExplicitConfirm] = useState(true);
  const docs = service?.required_documents || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-[#0B2D55]">
            {isTa ? "இறுதி சரிபார்ப்பு & உறுதிப்படுத்தல்" : "Review Your Appointment Details"}
          </h3>
          <p className="text-xs text-slate-600">
            {isTa
              ? "உறுதிப்படுத்தும் முன் அனைத்து விவரங்களையும் சரிபார்க்கவும். எதையும் மாற்ற Edit பொத்தானை அழுத்தலாம்."
              : "Verify every section carefully. Use Edit on any card without losing your selections."}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#DC4545] text-xs font-bold text-[#DC4545]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
        {/* Service Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-extrabold text-[#0B2D55]">
              {isTa ? "சேவை விவரம்" : "Service Information"}
            </span>
          </div>
          <div className="font-extrabold text-sm text-[#172B4D]">
            {service ? (isTa ? service.title_ta : service.title_en) : "-"}
          </div>
          <div className="text-slate-600">
            {service ? (isTa ? service.department_ta : service.department_en) : ""}
          </div>
          <div className="pt-1 flex flex-wrap gap-2 text-[11px]">
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#16A36A] font-extrabold border border-emerald-200">
              {isTa ? "முன்பதிவு கட்டணம்: ₹0" : "Booking Fee: ₹0"}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-0.5">
              <IndianRupee className="w-2.5 h-2.5" />
              {service && service.fee_amount > 0
                ? `${isTa ? "அரசு கட்டணம்" : "Govt Fee"}: ₹${service.fee_amount}`
                : isTa
                ? "அரசு கட்டணம் இல்லை"
                : "Govt Service Fee: ₹0"}
            </span>
          </div>
        </div>

        {/* CSC Centre Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-extrabold text-[#0B2D55] inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#1267C5]" />
              <span>{isTa ? "CSC மையம்" : "CSC Centre Information"}</span>
            </span>
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="text-[#1267C5] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              <span>{isTa ? "மாற்று" : "Edit"}</span>
            </button>
          </div>
          <div className="font-extrabold text-sm text-[#172B4D]">
            {center ? (isTa && center.centerName_ta ? center.centerName_ta : center.centerName) : "-"}
          </div>
          {center && (
            <p className="text-slate-600">
              {center.address}, {center.district} – {center.pincode} • 📞 {center.phone}
            </p>
          )}
        </div>

        {/* Appointment Date, Time & Desk */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-extrabold text-[#0B2D55] inline-flex items-center gap-1.5">
              <CalendarCheck2 className="w-3.5 h-3.5 text-[#1267C5]" />
              <span>{isTa ? "தேதி, நேரம் & கவுண்டர்" : "Appointment Slot & Desk"}</span>
            </span>
            <button
              type="button"
              onClick={() => onEditStep(3)}
              className="text-[#1267C5] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              <span>{isTa ? "மாற்று" : "Edit"}</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="p-2 rounded-lg bg-[#EAF3FF]">
              <div className="text-[10px] text-slate-500">{isTa ? "தேதி" : "Date"}</div>
              <div className="font-extrabold text-[#0B2D55]">{bookingDate}</div>
            </div>
            <div className="p-2 rounded-lg bg-[#EAF3FF]">
              <div className="text-[10px] text-slate-500">{isTa ? "நேரம்" : "Time"}</div>
              <div className="font-extrabold text-[#0B2D55]">{selectedSlot?.timeSlot || "-"}</div>
            </div>
            <div className="p-2 rounded-lg bg-[#EAF3FF]">
              <div className="text-[10px] text-slate-500">{isTa ? "கவுண்டர்" : "Desk"}</div>
              <div className="font-extrabold text-[#1267C5]">{selectedSlot?.seatLabel || "-"}</div>
            </div>
          </div>
        </div>

        {/* Citizen Information */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-extrabold text-[#0B2D55] inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#1267C5]" />
              <span>{isTa ? "குடிமகன் விவரம்" : "Citizen Information"}</span>
            </span>
            <button
              type="button"
              onClick={() => onEditStep(5)}
              className="text-[#1267C5] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              <span>{isTa ? "மாற்று" : "Edit"}</span>
            </button>
          </div>
          <div className="font-extrabold text-sm text-[#172B4D]">{customerName}</div>
          <div className="text-slate-700 font-semibold">📱 {customerPhone}</div>
          {customerNotes && <div className="text-slate-500">📝 {customerNotes}</div>}
        </div>
      </div>

      {/* Required Documents & Cancellation Policy */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
        <div className="font-extrabold text-[#0B2D55] flex items-center gap-1.5">
          <FileCheck2 className="w-4 h-4 text-[#16A36A]" />
          <span>{isTa ? "எடுத்துச் செல்ல வேண்டிய ஆவணங்கள் & ரத்து விதி" : "Documents & Cancellation Policy"}</span>
        </div>
        {docs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {docs.map((d) => {
              const ready = Boolean(checkedDocs[d.id]);
              return (
                <span
                  key={d.id}
                  className={`px-2.5 py-1 rounded-lg border font-semibold ${
                    ready
                      ? "bg-emerald-50 border-emerald-200 text-[#16A36A]"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {ready ? "✓ " : "• "}
                  {isTa ? d.name_ta : d.name_en}
                </span>
              );
            })}
          </div>
        )}
        <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200 flex items-start gap-2 text-[11px] text-slate-600">
          <ShieldAlert className="w-4 h-4 text-[#E8A317] shrink-0 mt-0.5" />
          <span>
            {isTa
              ? "ரத்து விதி: டிக்கெட் எண் & மொபைல் எண் கொண்டு /track-booking பக்கத்தில் எப்போது வேண்டுமானாலும் இலவசமாக ரத்து செய்யலாம்."
              : "Cancellation Policy: You can cancel free of charge anytime before service completion on /track-booking using your Ticket ID & registered mobile number."}
          </span>
        </div>
      </div>

      {/* Final Confirmation Checkbox & Button */}
      <label className="p-3.5 rounded-2xl bg-[#EAF3FF]/70 border border-[#1267C5]/30 flex items-center gap-2.5 cursor-pointer text-xs font-bold text-[#0B2D55]">
        <input
          type="checkbox"
          checked={explicitConfirm}
          onChange={(e) => setExplicitConfirm(e.target.checked)}
          className="w-4 h-4 accent-[#1267C5]"
        />
        <span>
          {isTa
            ? "மேற்கண்ட விவரங்கள் அனைத்தும் சரியானவை என உறுதிப்படுத்துகிறேன்."
            : "I confirm all appointment details above and request this CSC slot."}
        </span>
      </label>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 text-center"
        >
          ← {isTa ? "விவரத்திற்குத் திரும்பு" : "Back to Citizen Details"}
        </button>

        <button
          type="button"
          disabled={submitting || !explicitConfirm}
          onClick={onConfirmBooking}
          className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#16A36A] hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {submitting
              ? isTa
                ? "உறுதிப்படுத்துகிறது..."
                : "Confirming Appointment..."
              : isTa
              ? "அப்பாயின்ட்மென்ட்டை உறுதிப்படுத்து"
              : "Confirm Appointment"}
          </span>
        </button>
      </div>
    </div>
  );
};
