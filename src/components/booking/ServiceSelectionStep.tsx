"use client";

import React, { useMemo, useState } from "react";
import { GovernmentService } from "@/types/service";
import {
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Search,
  Sparkles,
  Tag,
} from "lucide-react";

interface ServiceSelectionStepProps {
  services: GovernmentService[];
  selectedSlug: string;
  recentSlugs: string[];
  language: "ta" | "en";
  onSelectService: (slug: string) => void;
  onContinue: () => void;
}

export const ServiceSelectionStep: React.FC<ServiceSelectionStepProps> = ({
  services,
  selectedSlug,
  recentSlugs,
  language,
  onSelectService,
  onContinue,
}) => {
  const isTa = language === "ta";
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => {
      if (s.category_id) set.add(s.category_id);
    });
    return ["all", ...Array.from(set)];
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (categoryFilter !== "all" && s.category_id !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.title_en.toLowerCase().includes(q) ||
        s.title_ta.toLowerCase().includes(q) ||
        s.department_en.toLowerCase().includes(q) ||
        s.short_desc_en.toLowerCase().includes(q)
      );
    });
  }, [services, search, categoryFilter]);

  const recentServices = useMemo(
    () =>
      recentSlugs
        .map((slug) => services.find((s) => s.slug === slug))
        .filter((s): s is GovernmentService => Boolean(s)),
    [recentSlugs, services]
  );

  const selectedService = useMemo(
    () => services.find((s) => s.slug === selectedSlug) || null,
    [services, selectedSlug]
  );

  const catLabel = (cat: string) => {
    if (cat === "all") return isTa ? "அனைத்து சேவைகளும்" : "All Services";
    if (cat === "services") return isTa ? "சான்றிதழ்கள் & வருவாய்" : "Certificates & Govt";
    if (cat === "schemes") return isTa ? "நலத்திட்டங்கள்" : "Welfare Schemes";
    return cat.replace(/[-_]/g, " ");
  };

  return (
    <div className="space-y-5">
      {/* Search & Category Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={isTa ? "சேவையைத் தேடுங்கள்" : "Search government services"}
            placeholder={
              isTa
                ? "சேவை, சான்றிதழ் அல்லது துறையைத் தேடுங்கள் (எ.கா. வருமானம், ஆதார்)..."
                : "Search service, certificate, or department (e.g. Income, Aadhaar)..."
            }
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border capitalize transition-colors ${
                categoryFilter === cat
                  ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-[#EAF3FF]"
              }`}
            >
              {catLabel(cat)}
            </button>
          ))}
        </div>

        {recentServices.length > 0 && !search && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-500">
              {isTa ? "சமீபத்தியவை:" : "Recently Viewed:"}
            </span>
            {recentServices.map((srv) => (
              <button
                key={srv.slug}
                type="button"
                onClick={() => onSelectService(srv.slug)}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                  selectedSlug === srv.slug
                    ? "bg-[#EAF3FF] border-[#1267C5] text-[#0B2D55]"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#1267C5]"
                }`}
              >
                {isTa ? srv.title_ta : srv.title_en}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Service Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
        {filteredServices.length === 0 ? (
          <div className="sm:col-span-2 p-8 text-center rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
            {isTa ? "பொருந்தும் சேவைகள் இல்லை." : "No services match your search."}
          </div>
        ) : (
          filteredServices.map((srv) => {
            const isSelected = srv.slug === selectedSlug;
            return (
              <button
                key={srv.slug}
                type="button"
                onClick={() => onSelectService(srv.slug)}
                className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? "border-[#1267C5] bg-[#EAF3FF]/70 ring-2 ring-[#1267C5]/25 shadow-sm"
                    : "border-slate-200 bg-white hover:border-[#008CFF]"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1267C5]">
                      {isTa ? srv.department_ta : srv.department_en}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {srv.is_popular && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[9px] font-extrabold">
                          {isTa ? "பிரபலம்" : "Popular"}
                        </span>
                      )}
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[#1267C5]" />}
                    </div>
                  </div>
                  <h3 className="font-extrabold text-sm text-[#172B4D] leading-snug">
                    {isTa ? srv.title_ta : srv.title_en}
                  </h3>
                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {isTa ? srv.short_desc_ta : srv.short_desc_en}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-[#16A36A] border border-emerald-200">
                    {isTa ? "ஸ்லாட் புக்கிங்: ₹0" : "Slot Booking: ₹0"}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    <IndianRupee className="w-2.5 h-2.5" />
                    {srv.fee_amount > 0
                      ? `${isTa ? "அரசு கட்டணம்" : "Govt Fee"}: ₹${srv.fee_amount}`
                      : isTa
                      ? "அரசு சேவை இலவசம்"
                      : "Govt Fee: Free"}
                  </span>
                  <span className="text-slate-500">
                    {(srv.required_documents || []).length} {isTa ? "ஆவணங்கள்" : "Docs"}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Selected Service Summary Card */}
      {selectedService && (
        <div className="rounded-2xl border border-[#1267C5]/30 bg-[#EAF3FF]/60 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1267C5]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isTa ? "தேர்ந்தெடுக்கப்பட்ட சேவை சுருக்கம்" : "Selected Service Summary"}</span>
              </div>
              <h4 className="text-base font-extrabold text-[#0B2D55]">
                {isTa ? selectedService.title_ta : selectedService.title_en}
              </h4>
              <p className="text-xs text-slate-700">
                {isTa ? selectedService.short_desc_ta : selectedService.short_desc_en}
              </p>
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="px-5 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs font-extrabold transition-colors shrink-0"
            >
              {isTa ? "அடுத்து: CSC மையம் தேர்வு →" : "Continue: Select CSC Centre →"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <div className="text-slate-500 flex items-center gap-1 text-[11px] font-semibold">
                <Clock className="w-3.5 h-3.5 text-[#1267C5]" />
                <span>{isTa ? "செயலாக்க காலம்" : "Expected Duration"}</span>
              </div>
              <div className="font-bold text-[#172B4D] mt-0.5">
                {isTa ? selectedService.processing_time_ta : selectedService.processing_time_en}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <div className="text-slate-500 flex items-center gap-1 text-[11px] font-semibold">
                <Tag className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>{isTa ? "கட்டண விவரம்" : "Booking vs Service Charge"}</span>
              </div>
              <div className="font-bold text-[#172B4D] mt-0.5">
                {isTa
                  ? `முன்பதிவு ₹0 • அரசு கட்டணம்: ${
                      selectedService.fee_amount > 0 ? `₹${selectedService.fee_amount}` : "இலவசம்"
                    }`
                  : `Booking ₹0 • Govt Fee: ${
                      selectedService.fee_amount > 0 ? `₹${selectedService.fee_amount}` : "Free"
                    }`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <div className="text-slate-500 flex items-center gap-1 text-[11px] font-semibold">
                <FileText className="w-3.5 h-3.5 text-[#E8A317]" />
                <span>{isTa ? "தேவையான ஆவணங்கள்" : "Required Documents"}</span>
              </div>
              <div className="font-bold text-[#172B4D] mt-0.5">
                {(selectedService.required_documents || []).filter((d) => d.mandatory).length}{" "}
                {isTa ? "கட்டாய ஆவணங்கள்" : "mandatory items"}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-600 bg-white/80 rounded-xl px-3 py-2 border border-slate-200">
            <strong>{isTa ? "குறிப்பு:" : "Transparency Notice:"}</strong>{" "}
            {isTa
              ? "MAKKAL AI-ல் ஸ்லாட் முன்பதிவு இலவசம் (₹0). ஆனால் அரசு சான்றிதழ் கட்டணம் அல்லது CSC ஆபரேட்டர் சேவைக் கட்டணம் அதிகாரப்பூர்வ விதிகளின்படி மையத்தில் பொருந்தும்."
              : "Slot booking on MAKKAL AI is free (₹0), which is distinct from applicable statutory government or CSC service charges payable at the centre."}
          </p>
        </div>
      )}
    </div>
  );
};
