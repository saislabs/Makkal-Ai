"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { PublicCscCenter } from "@/types/csc";
import {
  Building2,
  CheckCircle2,
  Clock,
  Columns,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  PhoneCall,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";

interface CentreFinderStepProps {
  centers: PublicCscCenter[];
  loading: boolean;
  selectedCenterId: string;
  selectedServiceSlug: string;
  language: "ta" | "en";
  onSelectCenter: (centerId: string) => void;
  onContinue: () => void;
  onBack?: () => void;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const CentreFinderStep: React.FC<CentreFinderStepProps> = ({
  centers,
  loading,
  selectedCenterId,
  selectedServiceSlug,
  language,
  onSelectCenter,
  onContinue,
  onBack,
}) => {
  const isTa = language === "ta";
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "all" | "today" | "tomorrow" | "earliest" | "service"
  >("all");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const districts = useMemo(() => {
    const s = new Set<string>();
    centers.forEach((c) => s.add(c.district));
    return ["all", ...Array.from(s)];
  }, [centers]);

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const enrichedAndFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = centers
      .map((c) => {
        const distanceKm =
          userCoords && typeof c.latitude === "number" && typeof c.longitude === "number"
            ? Number(haversineKm(userCoords.lat, userCoords.lng, c.latitude, c.longitude).toFixed(1))
            : null;
        return { ...c, distanceKm };
      })
      .filter((c) => {
        if (districtFilter !== "all" && c.district !== districtFilter) return false;
        if (availabilityFilter === "today" && (c.openSlotsToday ?? 0) <= 0) return false;
        if (availabilityFilter === "tomorrow" && (c.openSlotsTomorrow ?? 0) <= 0) return false;
        if (availabilityFilter === "service") {
          const offered = c.servicesOffered || [];
          if (!offered.includes("all") && !offered.includes(selectedServiceSlug)) return false;
        }
        if (q) {
          const hay = `${c.centerName} ${c.centerName_ta || ""} ${c.district} ${c.address} ${c.pincode} ${c.cscCode}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    if (availabilityFilter === "earliest") {
      return list.sort((a, b) => {
        const aDate = a.nextAvailableSlot ? `${a.nextAvailableSlot.date} ${a.nextAvailableSlot.timeSlot}` : "9999";
        const bDate = b.nextAvailableSlot ? `${b.nextAvailableSlot.date} ${b.nextAvailableSlot.timeSlot}` : "9999";
        return aDate.localeCompare(bDate);
      });
    }
    if (userCoords) {
      return list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  }, [centers, search, districtFilter, availabilityFilter, selectedServiceSlug, userCoords]);

  const activeCenter = useMemo(
    () => enrichedAndFiltered.find((c) => c.id === selectedCenterId) || enrichedAndFiltered[0] || null,
    [enrichedAndFiltered, selectedCenterId]
  );

  const compareCenters = useMemo(
    () => centers.filter((c) => compareIds.includes(c.id)),
    [centers, compareIds]
  );

  return (
    <div className="space-y-4">
      {/* Search + Controls Row */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isTa ? "பகுதி, பின்கோடு, CSC பெயர் தேடு..." : "Search by area, pincode, or CSC name..."
            }
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1267C5]"
          />
        </div>

        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          aria-label="Filter by district"
          className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#172B4D]"
        >
          {districts.map((d) => (
            <option key={d} value={d}>
              {d === "all" ? (isTa ? "அனைத்து மாவட்டங்கள்" : "All Districts") : d}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleLocateMe}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF3FF] text-xs font-bold text-[#1267C5] inline-flex items-center gap-1.5 shrink-0"
          >
            <LocateFixed className={`w-3.5 h-3.5 ${locating ? "animate-spin" : ""}`} />
            <span>{isTa ? "அருகில்" : "Nearby"}</span>
          </button>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                viewMode === "list" ? "bg-white text-[#0B2D55] shadow-sm" : "text-slate-600"
              }`}
            >
              {isTa ? "பட்டியல்" : "List"}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                viewMode === "map" ? "bg-white text-[#0B2D55] shadow-sm" : "text-slate-600"
              }`}
            >
              <MapIcon className="w-3 h-3" />
              <span>{isTa ? "வரைபடம்" : "Map"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Availability Filter Chips & Compare Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {[
            { id: "all", en: "Working Centres", ta: "அனைத்தும்" },
            { id: "today", en: "Available Today", ta: "இன்று காலி" },
            { id: "tomorrow", en: "Available Tomorrow", ta: "நாளை காலி" },
            { id: "earliest", en: "Earliest Appointment", ta: "விரைவான நேரம்" },
            { id: "service", en: "Service Available", ta: "இச்சேவை உள்ளது" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAvailabilityFilter(f.id as any)}
              className={`px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                availabilityFilter === f.id
                  ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {isTa ? f.ta : f.en}
            </button>
          ))}
        </div>

        {compareIds.length >= 2 && (
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-3 py-1 rounded-lg bg-[#EAF3FF] border border-[#1267C5] text-[#0B2D55] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Columns className="w-3.5 h-3.5" />
            <span>
              {isTa ? `ஒப்பிடு (${compareIds.length})` : `Compare (${compareIds.length})`}
            </span>
          </button>
        )}
      </div>

      {/* List OR Map View */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-100 border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : enrichedAndFiltered.length === 0 ? (
        <div className="p-8 rounded-2xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-600">
          {isTa
            ? "தேர்ந்தெடுத்த வடிகட்டிகளுக்குப் பொருந்தும் CSC மையம் இல்லை."
            : "No approved CSC centres match these filters."}
        </div>
      ) : viewMode === "map" ? (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="p-4 bg-[#EAF3FF]/60 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-[#0B2D55] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#1267C5]" />
              <span>
                {activeCenter
                  ? `${activeCenter.centerName} • ${activeCenter.district}`
                  : isTa
                  ? "மையத்தைத் தேர்ந்தெடுக்கவும்"
                  : "Select a CSC Pin"}
              </span>
            </div>
            {activeCenter && (
              <a
                href={
                  activeCenter.mapUrl ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${activeCenter.centerName} ${activeCenter.address} ${activeCenter.district} ${activeCenter.pincode}`
                  )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="font-extrabold text-[#1267C5] hover:underline inline-flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{isTa ? "Google Maps திற" : "Open Google Maps"}</span>
              </a>
            )}
          </div>

          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto">
            {enrichedAndFiltered.map((c) => {
              const selected = c.id === selectedCenterId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCenter(c.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selected
                      ? "bg-[#EAF3FF] border-[#1267C5] ring-2 ring-[#1267C5]/20"
                      : "bg-slate-50 border-slate-200 hover:border-[#008CFF]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#0B2D55]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#16A36A] shrink-0" />
                      {isTa && c.centerName_ta ? c.centerName_ta : c.centerName}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200">
                      {c.district}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    {c.address} – {c.pincode}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-bold">
                    <span className="text-[#16A36A]">
                      {c.openSlotsToday ?? 0} {isTa ? "இன்று காலி" : "open today"}
                    </span>
                    <span className="text-slate-600">{c.openTime} – {c.closeTime}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
          {enrichedAndFiltered.map((center) => {
            const isSelected = center.id === selectedCenterId;
            const isCompared = compareIds.includes(center.id);
            const desksCount = Math.min(Math.max(center.countersCount || 3, 1), 6);

            return (
              <div
                key={center.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isSelected
                    ? "border-[#1267C5] bg-[#EAF3FF]/60 ring-2 ring-[#1267C5]/20 shadow-sm"
                    : "border-slate-200 bg-white hover:border-[#008CFF]"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <Image
                    src={center.photoUrl || "/assets/icon-192x192.png"}
                    alt={center.centerName}
                    width={56}
                    height={56}
                    unoptimized
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-extrabold text-sm sm:text-base text-[#172B4D]">
                            {isTa && center.centerName_ta ? center.centerName_ta : center.centerName}
                          </h3>
                          {center.approvalStatus === "approved" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#16A36A] border border-emerald-200 text-[10px] font-extrabold">
                              <ShieldCheck className="w-3 h-3" />
                              <span>{isTa ? "சரிபார்க்கப்பட்டது" : "Verified"}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {center.address}, {center.district} – {center.pincode}
                          {center.distanceKm !== null && (
                            <span className="ml-2 font-bold text-[#1267C5]">
                              • {center.distanceKm} km away
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof center.rating === "number" && center.rating > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            <span>{center.rating.toFixed(1)}</span>
                            {typeof center.reviewCount === "number" && center.reviewCount > 0 && (
                              <span className="text-[10px] text-slate-500">({center.reviewCount})</span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700 font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#1267C5]" />
                        {center.openTime} – {center.closeTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <PhoneCall className="w-3.5 h-3.5 text-[#16A36A]" />
                        {center.phone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                        {desksCount} {isTa ? "சேவை கவுண்டர்கள்" : "Service Desks"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#16A36A] border border-emerald-200">
                          {(center.openSlotsToday ?? 0) > 0
                            ? `${center.openSlotsToday} ${isTa ? "இன்று காலி" : "slots open today"}`
                            : isTa
                            ? "இன்று நிறைவு"
                            : "Full today"}
                        </span>
                        {center.nextAvailableSlot && (
                          <span className="px-2 py-0.5 rounded-md bg-[#EAF3FF] text-[#0B2D55] border border-blue-200">
                            {isTa ? "அடுத்த ஸ்லாட்:" : "Next:"} {center.nextAvailableSlot.date} •{" "}
                            {center.nextAvailableSlot.timeSlot}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCompare(center.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                            isCompared
                              ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {isCompared ? (isTa ? "ஒப்பீட்டில் ✓" : "Comparing ✓") : isTa ? "ஒப்பிடு" : "Compare"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectCenter(center.id)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors inline-flex items-center gap-1 ${
                            isSelected
                              ? "bg-[#1267C5] text-white"
                              : "bg-[#0B2D55] hover:bg-[#1267C5] text-white"
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>
                            {isSelected
                              ? isTa
                                ? "தேர்ந்தெடுக்கப்பட்டது"
                                : "Selected"
                              : isTa
                              ? "தேர்வு செய்"
                              : "Select Centre"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            ← {isTa ? "சேவைக்குத் திரும்பு" : "Back to Service"}
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-slate-500">
            {selectedCenterId
              ? isTa
                ? "CSC மையம் தேர்வு செய்யப்பட்டது"
                : "CSC Centre selected"
              : isTa
              ? "தொடர ஒரு CSC மையத்தைத் தேர்வு செய்யவும்"
              : "Select an approved CSC centre to continue"}
          </span>
        )}
        <button
          type="button"
          disabled={!selectedCenterId}
          onClick={onContinue}
          className="px-5 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] disabled:opacity-50 text-white text-xs font-extrabold transition-colors"
        >
          {isTa ? "அடுத்து: தேதி & கவுண்டர் தேர்வு →" : "Continue: Choose Date & Desk →"}
        </button>
      </div>

      {/* Compare Centres Modal */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#0B2D55] text-white px-5 py-4 flex items-center justify-between">
              <div className="font-extrabold text-sm">
                {isTa ? "CSC மையங்கள் ஒப்பீடு" : "Compare Approved CSC Centres"}
              </div>
              <button type="button" onClick={() => setCompareOpen(false)} aria-label="Close comparison">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-2 pr-3 text-slate-500 font-bold">Criteria</th>
                    {compareCenters.map((c) => (
                      <th key={c.id} className="py-2 px-3 font-extrabold text-[#0B2D55]">
                        {c.centerName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-slate-600">District</td>
                    {compareCenters.map((c) => (
                      <td key={c.id} className="py-2.5 px-3">{c.district}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-slate-600">Working Hours</td>
                    {compareCenters.map((c) => (
                      <td key={c.id} className="py-2.5 px-3">{c.openTime} – {c.closeTime}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-slate-600">Service Desks</td>
                    {compareCenters.map((c) => (
                      <td key={c.id} className="py-2.5 px-3">{c.countersCount}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-slate-600">Slots Today</td>
                    {compareCenters.map((c) => (
                      <td key={c.id} className="py-2.5 px-3 font-bold text-[#16A36A]">
                        {c.openSlotsToday ?? 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-slate-600">Next Slot</td>
                    {compareCenters.map((c) => (
                      <td key={c.id} className="py-2.5 px-3">
                        {c.nextAvailableSlot
                          ? `${c.nextAvailableSlot.date} ${c.nextAvailableSlot.timeSlot}`
                          : "Check Calendar"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-slate-600">Action</td>
                    {compareCenters.map((c) => (
                      <td key={c.id} className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCenter(c.id);
                            setCompareOpen(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1267C5] text-white font-bold"
                        >
                          {isTa ? "தேர்வு செய்" : "Choose"}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
