"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { PublicCscCenter } from "@/types/csc";
import { Modal } from "@/components/ui/Modal";
import {
  ArrowRight,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  Clock,
  Columns,
  ExternalLink,
  FileCheck2,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  PhoneCall,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";

interface CentreFinderStepProps {
  centers: PublicCscCenter[];
  loading: boolean;
  selectedCenterId: string;
  selectedServiceSlug: string;
  selectedServiceTitle?: string;
  serviceDetailsHref?: string;
  officialPortalUrl?: string;
  initialDistrict?: string;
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
  selectedServiceTitle,
  serviceDetailsHref,
  officialPortalUrl,
  initialDistrict,
  language,
  onSelectCenter,
  onContinue,
  onBack,
}) => {
  const isTa = language === "ta";
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState(initialDistrict || "all");
  const [pincodeFilter, setPincodeFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"recommended" | "most_slots" | "rating" | "nearest">("recommended");
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "all" | "today" | "tomorrow" | "earliest" | "service"
  >("all");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    if (initialDistrict && initialDistrict !== "all") {
      setDistrictFilter(initialDistrict);
      setPincodeFilter("all");
    }
  }, [initialDistrict]);

  const districtCounts = useMemo(() => {
    const map = new Map<string, number>();
    centers.forEach((c) => {
      const d = c.district.trim();
      map.set(d, (map.get(d) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district));
  }, [centers]);

  const pincodesInScope = useMemo(() => {
    const scoped =
      districtFilter === "all"
        ? centers
        : centers.filter((c) => c.district.toLowerCase() === districtFilter.toLowerCase());
    const map = new Map<string, number>();
    scoped.forEach((c) => {
      if (c.pincode) map.set(c.pincode, (map.get(c.pincode) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([pincode, count]) => ({ pincode, count }))
      .sort((a, b) => a.pincode.localeCompare(b.pincode));
  }, [centers, districtFilter]);

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortBy("nearest");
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
        if (districtFilter !== "all" && c.district.toLowerCase() !== districtFilter.toLowerCase()) {
          return false;
        }
        if (pincodeFilter !== "all" && c.pincode !== pincodeFilter) return false;
        if (availabilityFilter === "today" && (c.openSlotsToday ?? 0) <= 0) return false;
        if (availabilityFilter === "tomorrow" && (c.openSlotsTomorrow ?? 0) <= 0) return false;
        if (availabilityFilter === "service") {
          const offered = c.servicesOffered || [];
          if (!offered.includes("all") && !offered.includes(selectedServiceSlug)) return false;
        }
        if (q) {
          const hay = `${c.centerName} ${c.centerName_ta || ""} ${c.district} ${c.address} ${c.landmark || ""} ${c.pincode} ${c.cscCode}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    if (availabilityFilter === "earliest" || sortBy === "recommended") {
      return list.sort((a, b) => {
        if (sortBy === "recommended" && userCoords) {
          const distDiff = (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
          if (Math.abs(distDiff) > 0.2) return distDiff;
        }
        const aDate = a.nextAvailableSlot ? `${a.nextAvailableSlot.date} ${a.nextAvailableSlot.timeSlot}` : "9999";
        const bDate = b.nextAvailableSlot ? `${b.nextAvailableSlot.date} ${b.nextAvailableSlot.timeSlot}` : "9999";
        const cmp = aDate.localeCompare(bDate);
        if (cmp !== 0) return cmp;
        return (b.openSlotsToday ?? 0) - (a.openSlotsToday ?? 0);
      });
    }
    if (sortBy === "most_slots") {
      return list.sort(
        (a, b) =>
          (b.openSlotsToday ?? 0) - (a.openSlotsToday ?? 0) ||
          (b.countersCount || 0) - (a.countersCount || 0)
      );
    }
    if (sortBy === "rating") {
      return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    if (sortBy === "nearest" && userCoords) {
      return list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  }, [centers, search, districtFilter, pincodeFilter, availabilityFilter, sortBy, selectedServiceSlug, userCoords]);

  const fastestCenterId = useMemo(() => {
    if (enrichedAndFiltered.length < 2) return null;
    const withSlot = enrichedAndFiltered.filter((c) => c.nextAvailableSlot);
    if (withSlot.length === 0) return null;
    const sorted = [...withSlot].sort((a, b) => {
      const aKey = `${a.nextAvailableSlot!.date} ${a.nextAvailableSlot!.timeSlot}`;
      const bKey = `${b.nextAvailableSlot!.date} ${b.nextAvailableSlot!.timeSlot}`;
      return aKey.localeCompare(bKey);
    });
    return sorted[0]?.id || null;
  }, [enrichedAndFiltered]);

  const activeCenter = useMemo(
    () => enrichedAndFiltered.find((c) => c.id === selectedCenterId) || enrichedAndFiltered[0] || null,
    [enrichedAndFiltered, selectedCenterId]
  );

  const compareCenters = useMemo(() => {
    return centers
      .filter((c) => compareIds.includes(c.id))
      .map((c) => {
        const distanceKm =
          userCoords && typeof c.latitude === "number" && typeof c.longitude === "number"
            ? Number(haversineKm(userCoords.lat, userCoords.lng, c.latitude, c.longitude).toFixed(1))
            : null;
        return { ...c, distanceKm };
      });
  }, [centers, compareIds, userCoords]);

  const compareWinners = useMemo(() => {
    if (compareCenters.length < 2) {
      return { fastestId: null, mostSlotsId: null, topRatedId: null, nearestId: null };
    }
    const withSlot = compareCenters.filter((c) => c.nextAvailableSlot);
    const fastest =
      withSlot.length > 0
        ? [...withSlot].sort((a, b) =>
            `${a.nextAvailableSlot!.date} ${a.nextAvailableSlot!.timeSlot}`.localeCompare(
              `${b.nextAvailableSlot!.date} ${b.nextAvailableSlot!.timeSlot}`
            )
          )[0]
        : null;
    const mostSlots = [...compareCenters].sort(
      (a, b) => (b.openSlotsToday ?? 0) - (a.openSlotsToday ?? 0)
    )[0];
    const topRated = [...compareCenters].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
    const withDist = compareCenters.filter((c) => c.distanceKm !== null);
    const nearest =
      withDist.length > 0
        ? [...withDist].sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))[0]
        : null;

    return {
      fastestId: fastest?.id || null,
      mostSlotsId: (mostSlots?.openSlotsToday ?? 0) > 0 ? mostSlots.id : null,
      topRatedId: topRated && topRated.rating > 0 ? topRated.id : null,
      nearestId: nearest?.id || null,
    };
  }, [compareCenters]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-3 shadow-2xs">
        <Loader2 className="w-7 h-7 text-[#0066CC] animate-spin mx-auto" />
        <div className="text-sm font-extrabold text-[#0B2D55]">
          {isTa
            ? "அருகிலுள்ள அங்கீகரிக்கப்பட்ட CSC மையங்களைத் தேடுகிறது..."
            : "Finding verified CSC centres near you..."}
        </div>
        <p className="text-xs text-slate-500">
          {isTa
            ? "சிறிது நேரம் காத்திருக்கவும்"
            : "Checking live centre availability & open desks"}
        </p>
      </div>
    );
  }

  if (centers.length === 0) {
    const docsHref =
      serviceDetailsHref || (selectedServiceSlug ? `/services/${encodeURIComponent(selectedServiceSlug)}` : "/services");
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center space-y-4 shadow-2xs">
        <div className="w-12 h-12 rounded-2xl bg-[#EAF3FF] border border-blue-200 flex items-center justify-center mx-auto">
          <Clock className="w-6 h-6 text-[#0066CC]" />
        </div>
        <div className="space-y-1.5">
          <div className="text-base sm:text-lg font-extrabold text-[#0B2D55]">
            {isTa
              ? "உங்கள் பகுதியில் CSC ஆன்லைன் ஸ்லாட் முன்பதிவு விரைவில் தொடங்கும்"
              : "Online CSC Slot Booking Opening Soon in Your Area"}
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            {isTa
              ? `${selectedServiceTitle ? `"${selectedServiceTitle}" சேவைக்கான ` : ""}அருகிலுள்ள CSC / இ-சேவை மையங்கள் தற்போது சரிபார்க்கப்பட்டு வருகின்றன. அதுவரை தேவையான ஆவணங்கள் மற்றும் தகுதியைச் சரிபார்த்து, அதிகாரப்பூர்வ இணையதளம் வழியாகவோ அல்லது உங்கள் அருகிலுள்ள இ-சேவை மையத்திலோ விண்ணப்பிக்கலாம்.`
              : `Verified nearby CSC & e-Sevai centres${selectedServiceTitle ? ` for ${selectedServiceTitle}` : ""} are currently being onboarded across Tamil Nadu. Meanwhile, you can review the required documents & eligibility checklist or continue via the official government portal.`}
          </p>
        </div>
        <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700"
            >
              ← {isTa ? "பின்செல்" : "Go Back"}
            </button>
          )}
          <Link
            href={docsHref}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0066CC] hover:bg-[#0B2D55] text-white text-xs sm:text-sm font-extrabold shadow-xs transition-colors"
          >
            <FileCheck2 className="w-4 h-4 text-[#FFB800]" />
            <span>{isTa ? "ஆவணங்கள் & தகுதி பார்க்க →" : "View Documents & Eligibility →"}</span>
          </Link>
          {officialPortalUrl ? (
            <a
              href={officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#0066CC]/30 bg-[#EAF3FF] hover:bg-blue-100 text-[#0B2D55] text-xs sm:text-sm font-bold transition-colors"
            >
              <span>{isTa ? "அதிகாரப்பூர்வ தளம்" : "Official Portal"}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#0066CC]" />
            </a>
          ) : (
            <Link
              href="/assistant"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#0066CC]/30 bg-[#EAF3FF] hover:bg-blue-100 text-[#0B2D55] text-xs sm:text-sm font-bold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0066CC]" />
              <span>{isTa ? "AI உதவியாளரிடம் கேளுங்கள்" : "Ask AI Assistant"}</span>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search + Controls Row */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isTa ? "பகுதி, பின்கோடு அல்லது CSC பெயர்..." : "Search area, pincode, or CSC name..."
            }
            className="w-full min-h-[48px] sm:min-h-[50px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm sm:text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPincodeFilter("all");
            }}
            aria-label="Filter by district"
            className="w-full sm:w-auto min-h-[46px] sm:min-h-[50px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm sm:text-base font-bold text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
          >
            <option value="all">
              {isTa ? `அனைத்து மாவட்டங்கள் (${centers.length})` : `All Districts (${centers.length})`}
            </option>
            {districtCounts.map((d) => (
              <option key={d.district} value={d.district}>
                {d.district} ({d.count})
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLocateMe}
              className="min-h-[44px] sm:min-h-[50px] px-3 sm:px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-[#EAF3FF] active:scale-95 text-xs sm:text-sm font-bold text-[#0066CC] inline-flex items-center justify-center gap-1.5 shrink-0 transition-all whitespace-nowrap"
            >
              <LocateFixed className={`w-4 h-4 shrink-0 ${locating ? "animate-spin" : ""}`} />
              <span>{isTa ? "அருகில்" : "Nearby"}</span>
            </button>

            <div className="inline-flex rounded-xl border border-slate-300 bg-slate-100 p-1 shrink-0 min-h-[44px] sm:min-h-[50px]">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`min-h-[34px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  viewMode === "list" ? "bg-white text-[#07152D] shadow-sm" : "text-slate-600"
                }`}
              >
                {isTa ? "பட்டியல்" : "List"}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`min-h-[34px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap inline-flex items-center gap-1 transition-all ${
                  viewMode === "map" ? "bg-white text-[#07152D] shadow-sm" : "text-slate-600"
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{isTa ? "வரைபடம்" : "Map"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* District Pills with Centre Counts + Pincode Sub-filter for Multi-CSC Districts */}
      {districtCounts.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => {
              setDistrictFilter("all");
              setPincodeFilter("all");
            }}
            className={`px-3 py-1.5 rounded-full font-bold border whitespace-nowrap shrink-0 transition-all ${
              districtFilter === "all"
                ? "bg-[#00529B] text-white border-[#00529B] shadow-2xs"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {isTa ? `அனைத்தும் (${centers.length})` : `All Centres (${centers.length})`}
          </button>
          {districtCounts.map((d) => {
            const active = districtFilter.toLowerCase() === d.district.toLowerCase();
            return (
              <button
                key={d.district}
                type="button"
                onClick={() => {
                  setDistrictFilter(d.district);
                  setPincodeFilter("all");
                }}
                className={`px-3 py-1.5 rounded-full font-bold border whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? "bg-[#00529B] text-white border-[#00529B] shadow-2xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {d.district} ({d.count})
              </button>
            );
          })}
        </div>
      )}

      {/* Multi-CSC Pincode Filter & Sort Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/90 text-[11px]">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="font-extrabold text-[#0B2D55]">
            {districtFilter === "all"
              ? isTa
                ? `${enrichedAndFiltered.length} அங்கீகரிக்கப்பட்ட CSC மையங்கள்`
                : `${enrichedAndFiltered.length} Approved CSC Centres`
              : isTa
              ? `${districtFilter}: ${enrichedAndFiltered.length} CSC மையங்கள்`
              : `${districtFilter}: ${enrichedAndFiltered.length} CSC Centre${enrichedAndFiltered.length === 1 ? "" : "s"}`}
          </span>
          {pincodesInScope.length > 1 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400">•</span>
              <button
                type="button"
                onClick={() => setPincodeFilter("all")}
                className={`px-2 py-0.5 rounded-md font-bold transition-colors ${
                  pincodeFilter === "all"
                    ? "bg-[#EAF3FF] text-[#00529B]"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {isTa ? "எல்லா பின்கோடு" : "All Areas"}
              </button>
              {pincodesInScope.map((p) => (
                <button
                  key={p.pincode}
                  type="button"
                  onClick={() => setPincodeFilter(p.pincode)}
                  className={`px-2 py-0.5 rounded-md font-bold tabular-nums transition-colors ${
                    pincodeFilter === p.pincode
                      ? "bg-[#EAF3FF] text-[#00529B] ring-1 ring-[#1267C5]/40"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {p.pincode} {p.count > 1 ? `(${p.count})` : ""}
                </button>
              ))}
            </div>
          )}
        </div>

        <label className="inline-flex items-center gap-1.5 font-bold text-slate-600 shrink-0">
          <ArrowUpDown className="w-3.5 h-3.5 text-[#1267C5]" />
          <select
            value={sortBy}
            onChange={(e) => {
              const v = e.target.value as typeof sortBy;
              setSortBy(v);
              if (v === "nearest" && !userCoords) handleLocateMe();
            }}
            aria-label={isTa ? "வரிசைப்படுத்து" : "Sort CSC centres"}
            className="bg-transparent font-bold text-[#0B2D55] focus:outline-none cursor-pointer"
          >
            <option value="recommended">{isTa ? "விரைவான ஸ்லாட்" : "Earliest Slot"}</option>
            <option value="most_slots">{isTa ? "அதிக காலி ஸ்லாட்" : "Most Slots Today"}</option>
            <option value="rating">{isTa ? "சிறந்த மதிப்பீடு" : "Top Rated"}</option>
            <option value="nearest">{isTa ? "அருகிலுள்ள தூரம்" : "Nearest First"}</option>
          </select>
        </label>
      </div>

      {/* Availability Filter Chips & Compare Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center sm:flex-wrap gap-1.5 text-[11px] overflow-x-auto no-scrollbar pb-0.5">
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
              className={`px-3 py-1.5 rounded-lg font-bold border whitespace-nowrap shrink-0 transition-all active:scale-95 ${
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
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Columns className="w-3.5 h-3.5 text-[#FFB800]" />
            <span>
              {isTa ? `ஒப்பிடு (${compareIds.length})` : `Compare (${compareIds.length})`}
            </span>
          </button>
        )}
      </div>

      {/* Live Compare Tray Dock — Visible as soon as 1st centre is tapped */}
      {compareCenters.length > 0 && (
        <div className="rounded-2xl bg-[#EAF3FF] border border-[#1267C5]/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B2D55] text-white text-[11px] font-extrabold shrink-0">
              <Columns className="w-3.5 h-3.5 text-[#FFB800]" />
              <span>
                {isTa
                  ? `ஒப்பீடு ${compareCenters.length}/3`
                  : `Compare ${compareCenters.length}/3`}
              </span>
            </span>

            {compareCenters.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-white border border-blue-200 text-xs font-bold text-[#0B2D55]"
              >
                <span className="truncate max-w-[160px]">
                  {isTa && c.centerName_ta ? c.centerName_ta : c.centerName}
                </span>
                <button
                  type="button"
                  onClick={() => toggleCompare(c.id)}
                  aria-label={`Remove ${c.centerName} from compare`}
                  className="p-0.5 rounded hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}

            {compareCenters.length === 1 && (
              <span className="text-xs font-semibold text-[#00529B]">
                {isTa
                  ? "ஒப்பிட இன்னும் 1 மையத்தைத் தேர்வு செய்க"
                  : "Pick 1 more centre to compare side-by-side"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {isTa ? "அழி" : "Clear"}
            </button>
            <button
              type="button"
              disabled={compareCenters.length < 2}
              onClick={() => setCompareOpen(true)}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0066CC] hover:bg-[#07152D] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>
                {isTa
                  ? `ஒப்பிட்டுப் பார் (${compareCenters.length})`
                  : `Compare Now (${compareCenters.length})`}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* List OR Map View */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-100 border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : enrichedAndFiltered.length === 0 ? (
        <div className="p-8 rounded-2xl border border-slate-200 bg-slate-50 text-center space-y-3">
          <div className="text-sm font-bold text-[#0B2D55]">
            {centers.length === 0
              ? isTa
                ? "உங்கள் பகுதியில் CSC ஆன்லைன் ஸ்லாட் முன்பதிவு விரைவில் தொடங்கும்"
                : "Online CSC Slot Booking Opening Soon in Your Area"
              : isTa
                ? "தேர்ந்தெடுத்த வடிகட்டிகளுக்குப் பொருந்தும் CSC மையம் இல்லை."
                : "No approved CSC centres match these filters."}
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {centers.length === 0
              ? isTa
                ? "அருகிலுள்ள CSC / இ-சேவை மையங்கள் சரிபார்க்கப்பட்டு வருகின்றன. அதுவரை சேவை ஆவணங்கள் மற்றும் தகுதியைச் சரிபார்க்கலாம்."
                : "Verified nearby CSC & e-Sevai centres are being onboarded. Meanwhile, you can check required documents & eligibility."
              : isTa
                ? "வடிகட்டிகளை மாற்றி மீண்டும் முயற்சிக்கவும்."
                : "Try clearing or changing your search, district, or availability filter."}
          </p>
          {centers.length === 0 && (
            <Link
              href={
                serviceDetailsHref ||
                (selectedServiceSlug ? `/services/${encodeURIComponent(selectedServiceSlug)}` : "/services")
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0066CC] text-white text-xs font-bold hover:bg-[#00529B]"
            >
              {isTa ? "ஆவணங்கள் & தகுதி பார்க்க →" : "View Documents & Eligibility →"}
            </Link>
          )}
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
        <div className="space-y-3 lg:max-h-[420px] lg:overflow-y-auto lg:pr-1">
          {enrichedAndFiltered.map((center) => {
            const isSelected = center.id === selectedCenterId;
            const isCompared = compareIds.includes(center.id);
            const desksCount = Math.min(Math.max(center.countersCount || 3, 1), 6);

            return (
              <div
                key={center.id}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-colors ${
                  isSelected
                    ? "border-[#1267C5] bg-[#EAF3FF]/60 ring-2 ring-[#1267C5]/20 shadow-sm"
                    : "border-slate-200 bg-white hover:border-[#008CFF]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <Image
                    src={center.photoUrl || "/assets/icon-192x192.png"}
                    alt={center.centerName}
                    width={52}
                    height={52}
                    unoptimized
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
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
                          {fastestCenterId === center.id && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                              <Sparkles className="w-3 h-3 text-amber-500" />
                              <span>{isTa ? "விரைவான ஸ்லாட்" : "Fastest Slot"}</span>
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                            {center.cscCode}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {center.address}
                          {center.landmark ? ` (${center.landmark})` : ""}, {center.district} – {center.pincode}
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

                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          disabled={!isCompared && compareIds.length >= 3}
                          onClick={() => toggleCompare(center.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                            isCompared
                              ? "bg-[#0066CC] text-white border-[#0066CC]"
                              : compareIds.length >= 3
                              ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-[#EAF3FF] hover:border-[#0066CC]"
                          }`}
                        >
                          {isCompared
                            ? isTa
                              ? "ஒப்பீட்டில் ✓"
                              : "Added ✓"
                            : compareIds.length >= 3
                            ? isTa
                              ? "அதிகபட்சம் 3"
                              : "Max 3"
                            : isTa
                            ? "+ ஒப்பிடு"
                            : "+ Compare"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectCenter(center.id)}
                          className={`flex-1 sm:flex-initial min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-extrabold transition-all active:scale-[0.98] inline-flex items-center justify-center gap-1 ${
                            isSelected
                              ? "bg-[#1267C5] text-white"
                              : "bg-[#0066CC] hover:bg-[#0B2D55] text-white shadow-2xs"
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>
                            {isSelected
                              ? isTa
                                ? "தொடர்க →"
                                : "Continue →"
                              : isTa
                              ? "தேர்வு செய்க →"
                              : "Select Centre →"}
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

      {/* Navigation Buttons (Desktop lg+ or when Back is provided) */}
      <div className={`${onBack ? "flex" : "hidden lg:flex"} items-center justify-between gap-3 pt-2 border-t border-slate-200`}>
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

      {/* Side-by-Side CSC Comparison Modal */}
      <Modal
        isOpen={compareOpen && compareCenters.length >= 2}
        onClose={() => setCompareOpen(false)}
        maxWidth="4xl"
        badge={isTa ? "CSC மையங்கள் ஒப்பீடு" : "SIDE-BY-SIDE COMPARISON"}
        title={
          isTa
            ? `${compareCenters.length} அங்கீகரிக்கப்பட்ட CSC மையங்கள் ஒப்பீடு`
            : `Compare ${compareCenters.length} Approved CSC Centres`
        }
        description={
          isTa
            ? "நேரம், டெஸ்க் எண்ணிக்கை, இடம் மற்றும் மதிப்பீட்டை ஒப்பிட்டு சிறந்த மையத்தைத் தேர்வு செய்யவும்."
            : "Compare live slots, counters, working hours, distance, and location side-by-side."
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <button
              type="button"
              onClick={() => {
                setCompareIds([]);
                setCompareOpen(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              {isTa ? "ஒப்பீட்டை அழி" : "Clear Compare List"}
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(false)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#07152D] text-white text-xs sm:text-sm font-extrabold"
            >
              {isTa ? "மூடு" : "Close"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Mobile Cards Comparison View (< md) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {compareCenters.map((c) => {
              const isFastest = compareWinners.fastestId === c.id;
              const isMostSlots = compareWinners.mostSlotsId === c.id;
              const isNearest = compareWinners.nearestId === c.id;
              const isTopRated = compareWinners.topRatedId === c.id;
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {isFastest && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                            ⚡ {isTa ? "விரைவான ஸ்லாட்" : "Fastest Slot"}
                          </span>
                        )}
                        {isMostSlots && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                            {isTa ? "அதிக காலி" : "Most Slots"}
                          </span>
                        )}
                        {isNearest && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[10px] font-extrabold">
                            {isTa ? "மிக அருகில்" : "Nearest"}
                          </span>
                        )}
                        {isTopRated && (
                          <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 text-[10px] font-extrabold">
                            ★ {c.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-sm text-[#07152D]">
                        {isTa && c.centerName_ta ? c.centerName_ta : c.centerName}
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        {c.address}
                        {c.landmark ? ` (${c.landmark})` : ""}, {c.district} – {c.pincode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(c.id)}
                      aria-label={`Remove ${c.centerName}`}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F4F8FD] p-3 rounded-xl">
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {isTa ? "இன்று காலி" : "Today Open"}
                      </div>
                      <div className="font-extrabold text-[#16A36A]">
                        {c.openSlotsToday ?? 0} {isTa ? "ஸ்லாட்" : "slots"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {isTa ? "அடுத்த ஸ்லாட்" : "Next Slot"}
                      </div>
                      <div className="font-extrabold text-[#0B2D55]">
                        {c.nextAvailableSlot
                          ? `${c.nextAvailableSlot.date} • ${c.nextAvailableSlot.timeSlot}`
                          : isTa
                          ? "காலெண்டர் பார்"
                          : "Check Calendar"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {isTa ? "வேலை நேரம்" : "Hours"}
                      </div>
                      <div className="font-bold text-slate-800">
                        {c.openTime} – {c.closeTime}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        {isTa ? "கவுண்டர் & தூரம்" : "Desks / Distance"}
                      </div>
                      <div className="font-bold text-slate-800">
                        {c.countersCount} {isTa ? "டெஸ்க்" : "Desks"}
                        {c.distanceKm !== null ? ` • ${c.distanceKm} km` : ""}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectCenter(c.id);
                      setCompareOpen(false);
                    }}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{isTa ? "இம்மையத்தைத் தேர்வு செய் →" : "Select Centre & Pick Slot →"}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Desktop Comparison Matrix (md+) */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                  <th className="py-3.5 px-4 text-slate-500 font-extrabold uppercase tracking-wider w-44">
                    {isTa ? "ஒப்பீட்டு விவரம்" : "Criteria"}
                  </th>
                  {compareCenters.map((c) => (
                    <th key={c.id} className="py-3.5 px-4 align-top min-w-[200px]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200/70 text-slate-700">
                            {c.cscCode}
                          </span>
                          <div className="font-extrabold text-sm text-[#07152D]">
                            {isTa && c.centerName_ta ? c.centerName_ta : c.centerName}
                          </div>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {compareWinners.fastestId === c.id && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                                ⚡ {isTa ? "விரைவான ஸ்லாட்" : "Fastest Slot"}
                              </span>
                            )}
                            {compareWinners.mostSlotsId === c.id && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                                {isTa ? "அதிக காலி" : "Most Slots"}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(c.id)}
                          aria-label={`Remove ${c.centerName}`}
                          className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    {isTa ? "முகவரி & அடையாளம்" : "Location & Landmark"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3 px-4 text-slate-700">
                      <div className="font-semibold text-[#0B2D55]">{c.district} – {c.pincode}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {c.address}
                        {c.landmark ? ` (${c.landmark})` : ""}
                      </div>
                      {c.distanceKm !== null && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-blue-50 text-[#0066CC] font-bold text-[10px]">
                          {c.distanceKm} km away
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    {isTa ? "வேலை நேரம் & ஸ்லாட்" : "Hours & Slot Length"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3 px-4 font-semibold text-slate-800">
                      <div>{c.openTime} – {c.closeTime}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.slotDurationMinutes || 30} min / slot
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    {isTa ? "சேவை கவுண்டர்கள்" : "Service Desks"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3 px-4 font-bold text-[#0B2D55]">
                      {c.countersCount} {isTa ? "கவுண்டர்கள்" : "Desks"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    {isTa ? "இன்று / நாளை காலி" : "Slots Today / Tomorrow"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3 px-4">
                      <span
                        className={`font-extrabold ${
                          compareWinners.mostSlotsId === c.id ? "text-[#16A36A]" : "text-slate-800"
                        }`}
                      >
                        {c.openSlotsToday ?? 0} {isTa ? "இன்று" : "today"}
                      </span>{" "}
                      <span className="text-slate-400">•</span>{" "}
                      <span className="font-semibold text-slate-600">
                        {c.openSlotsTomorrow ?? 0} {isTa ? "நாளை" : "tomorrow"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    {isTa ? "அடுத்த காலி ஸ்லாட்" : "Earliest Next Slot"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3 px-4 font-bold text-[#00529B]">
                      {c.nextAvailableSlot
                        ? `${c.nextAvailableSlot.date} • ${c.nextAvailableSlot.timeSlot}`
                        : isTa
                        ? "காலெண்டர் பார்"
                        : "Check Calendar"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-600">
                    {isTa ? "மதிப்பீடு & தொடர்பு" : "Rating & Phone"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3 px-4">
                      <div className="font-bold text-amber-800">
                        ★ {c.rating > 0 ? c.rating.toFixed(1) : "New"}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{c.phone}</div>
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#F8FAFC]">
                  <td className="py-3.5 px-4 font-bold text-slate-600">
                    {isTa ? "தேர்வு" : "Action"}
                  </td>
                  {compareCenters.map((c) => (
                    <td key={c.id} className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCenter(c.id);
                          setCompareOpen(false);
                        }}
                        className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>{isTa ? "தேர்வு செய் →" : "Select Centre →"}</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  );
};
