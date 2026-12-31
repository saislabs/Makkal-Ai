"use client";

import React, { useMemo, useState } from "react";
import {
  DateAvailabilitySummary,
  PublicCscCenter,
  SLOT_TIME_GROUPS,
} from "@/types/csc";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Sparkles,
  Unlock,
  Zap,
} from "lucide-react";

interface DateAndDeskStepProps {
  center: PublicCscCenter | null;
  calendarSummary: DateAvailabilitySummary[];
  bookingDate: string;
  bookedKeys: Set<string>;
  heldByOthersKeys: Set<string>;
  selectedSlot: { timeSlot: string; seatLabel: string } | null;
  holdSecondsLeft: number;
  loadingSlots: boolean;
  language: "ta" | "en";
  onChangeDate: (date: string) => void;
  onSelectDesk: (timeSlot: string, seatLabel: string) => void;
  onReleaseHold: () => void;
  onContinue: () => void;
  onBack: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function parseSlotTimeMinutes(timeSlot: string): number {
  const m = timeSlot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 24 * 60;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const meridiem = m[3].toUpperCase();
  if (meridiem === "PM" && hh !== 12) hh += 12;
  if (meridiem === "AM" && hh === 12) hh = 0;
  return hh * 60 + mm;
}

export const DateAndDeskStep: React.FC<DateAndDeskStepProps> = ({
  center,
  calendarSummary,
  bookingDate,
  bookedKeys,
  heldByOthersKeys,
  selectedSlot,
  holdSecondsLeft,
  loadingSlots,
  language,
  onChangeDate,
  onSelectDesk,
  onReleaseHold,
  onContinue,
  onBack,
}) => {
  const isTa = language === "ta";
  const [periodFilter, setPeriodFilter] = useState<"all" | "Morning" | "Afternoon" | "Evening">("all");
  const [showMonthView, setShowMonthView] = useState(false);
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const calMap = useMemo(() => {
    const m = new Map<string, DateAvailabilitySummary>();
    calendarSummary.forEach((d) => m.set(d.date, d));
    return m;
  }, [calendarSummary]);

  const upcoming7 = useMemo(() => calendarSummary.slice(0, 7), [calendarSummary]);

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const isTodaySelected = bookingDate === todayStr;
  const nowMinutesToday = useMemo(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }, []);

  const isSlotPassed = React.useCallback(
    (timeSlot: string) => {
      if (!isTodaySelected) return false;
      return parseSlotTimeMinutes(timeSlot) <= nowMinutesToday + 15;
    },
    [isTodaySelected, nowMinutesToday]
  );

  const seatLabels = useMemo(() => {
    const count = Math.min(Math.max(center?.countersCount || 3, 1), 6);
    return Array.from({ length: count }, (_, i) => `V${i + 1}`);
  }, [center?.countersCount]);

  const activeGroups = useMemo(() => {
    const customSet =
      center?.customTimeSlots && center.customTimeSlots.length > 0
        ? new Set(center.customTimeSlots)
        : null;
    return SLOT_TIME_GROUPS.filter((g) => periodFilter === "all" || g.period === periodFilter).map(
      (g) => ({
        ...g,
        slots: customSet ? g.slots.filter((s) => customSet.has(s)) : [...g.slots],
      })
    ).filter((g) => g.slots.length > 0);
  }, [center?.customTimeSlots, periodFilter]);

  // Compute Smart Slot Recommendations strictly from live slot occupancy
  const recommendations = useMemo(() => {
    let earliest: { timeSlot: string; seatLabel: string } | null = null;
    let bestAvailable: { timeSlot: string; seatLabel: string; freeInSlot: number } | null = null;
    let lessBusy: { timeSlot: string; seatLabel: string; freeInSlot: number } | null = null;
    let totalOpen = 0;

    for (const grp of SLOT_TIME_GROUPS) {
      for (const slot of grp.slots) {
        if (isSlotPassed(slot)) continue;
        const openSeatsInSlot: string[] = [];
        for (const seat of seatLabels) {
          const key = `${slot}|${seat}|online`;
          if (!bookedKeys.has(key) && !heldByOthersKeys.has(key)) {
            openSeatsInSlot.push(seat);
          }
        }
        totalOpen += openSeatsInSlot.length;
        if (openSeatsInSlot.length > 0) {
          if (!earliest) {
            earliest = { timeSlot: slot, seatLabel: openSeatsInSlot[0] };
          }
          if (!bestAvailable || openSeatsInSlot.length > bestAvailable.freeInSlot) {
            bestAvailable = {
              timeSlot: slot,
              seatLabel: openSeatsInSlot[0],
              freeInSlot: openSeatsInSlot.length,
            };
          }
          if (
            openSeatsInSlot.length === seatLabels.length &&
            !lessBusy &&
            slot !== earliest.timeSlot
          ) {
            lessBusy = {
              timeSlot: slot,
              seatLabel: openSeatsInSlot[0],
              freeInSlot: openSeatsInSlot.length,
            };
          }
        }
      }
    }
    return { earliest, bestAvailable, lessBusy, totalOpen };
  }, [seatLabels, bookedKeys, heldByOthersKeys, isSlotPassed]);

  const monthCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; dayNum: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      cells.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: day });
    }
    return cells;
  }, [monthCursor]);

  const selectedDayInfo = calMap.get(bookingDate);
  const isSelectedHoliday = Boolean(center?.blockedDates?.includes(bookingDate)) || selectedDayInfo?.status === "holiday";

  return (
    <div className="space-y-5">
      {/* STEP 3: Date Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0B2D55] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#1267C5]" />
              <span>{isTa ? "தேதியைத் தேர்ந்தெடுக்கவும்" : "Choose Appointment Date"}</span>
            </div>
            {center && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                {center.openTime} – {center.closeTime} •{" "}
                {center.slotDurationMinutes || 30} {isTa ? "நிமிட ஸ்லாட்" : "min per appointment"}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMonthView((v) => !v)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF3FF] text-xs font-bold text-[#1267C5]"
          >
            {showMonthView
              ? isTa
                ? "7 நாட்கள் பார்வை"
                : "7-Day Strip"
              : isTa
              ? "முழு மாத நாட்காட்டி"
              : "Full Month Calendar"}
          </button>
        </div>

        {/* Colour Availability Legend for Dates */}
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A36A]" />
            {isTa ? "காலி உள்ளது" : "Available"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E8A317]" />
            {isTa ? "குறைவான ஸ்லாட்" : "Limited"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            {isTa ? "விடுமுறை / இல்லை" : "Unavailable / Holiday"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1267C5]" />
            {isTa ? "தேர்ந்தெடுத்த தேதி" : "Selected"}
          </span>
        </div>

        {!showMonthView ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {upcoming7.map((d, idx) => {
              const dt = new Date(`${d.date}T00:00:00`);
              const dayLabel =
                idx === 0
                  ? isTa
                    ? "இன்று"
                    : "TODAY"
                  : idx === 1
                  ? isTa
                    ? "நாளை"
                    : "TOM"
                  : dt.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase();
              const monthLabel = dt.toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
              const dateNum = String(dt.getDate()).padStart(2, "0");
              const isSelected = bookingDate === d.date;
              const disabled = d.status === "holiday" || d.status === "full";

              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeDate(d.date)}
                  className={`min-w-[78px] px-3 py-2.5 rounded-2xl border text-center transition-all shrink-0 ${
                    isSelected
                      ? "bg-[#1267C5] text-white border-[#1267C5] shadow-md"
                      : disabled
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                      : "bg-white text-[#172B4D] border-slate-200 hover:border-[#008CFF]"
                  }`}
                >
                  <div className={`text-[10px] font-bold ${isSelected ? "text-amber-300" : "text-slate-500"}`}>
                    {dayLabel}
                  </div>
                  <div className="text-base font-extrabold leading-tight mt-0.5">{dateNum}</div>
                  <div className="text-[10px] font-semibold opacity-80">{monthLabel}</div>
                  <div className="mt-1 flex items-center justify-center gap-1 text-[9px] font-extrabold">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected
                          ? "bg-white"
                          : d.status === "available"
                          ? "bg-[#16A36A]"
                          : d.status === "limited"
                          ? "bg-[#E8A317]"
                          : "bg-slate-400"
                      }`}
                    />
                    <span>{d.status === "holiday" ? (isTa ? "விடுமுறை" : "Closed") : `${d.availableDesks}`}</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
                }
                aria-label="Previous month"
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-sm font-extrabold text-[#0B2D55]">
                {monthCursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
              </div>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
                }
                aria-label="Next month"
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const info = calMap.get(cell.dateStr);
                const isPast = cell.dateStr < todayStr;
                const isUnavailable = isPast || !info || info.status === "holiday" || info.status === "full";
                const isSelected = bookingDate === cell.dateStr;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={isUnavailable}
                    onClick={() => onChangeDate(cell.dateStr)}
                    className={`p-1.5 rounded-xl border text-center transition-all ${
                      isSelected
                        ? "bg-[#1267C5] text-white border-[#1267C5] font-extrabold"
                        : isUnavailable
                        ? "bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed"
                        : "bg-white text-[#172B4D] border-slate-200 hover:border-[#008CFF]"
                    }`}
                  >
                    <div className="text-xs font-bold">{cell.dayNum}</div>
                    {info && !isPast && (
                      <div className="flex items-center justify-center gap-0.5 text-[9px] font-bold mt-0.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected
                              ? "bg-white"
                              : info.status === "available"
                              ? "bg-[#16A36A]"
                              : info.status === "limited"
                              ? "bg-[#E8A317]"
                              : "bg-slate-300"
                          }`}
                        />
                        <span>{info.status === "holiday" ? "Off" : info.availableDesks}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Holiday Notice */}
      {isSelectedHoliday ? (
        <div className="p-5 rounded-2xl bg-slate-100 border border-slate-300 text-xs text-slate-700 text-center font-semibold">
          {isTa
            ? "தேர்ந்தெடுத்த தேதி CSC மையத்தின் விடுமுறை நாளாகும். தயவுசெய்து வேறு தேதியைத் தேர்வு செய்யவும்."
            : "The selected CSC centre is closed/holiday on this date. Please choose another green date."}
        </div>
      ) : (
        <>
          {/* Smart Slot Recommendations Bar (backed strictly by actual occupancy) */}
          {(recommendations.earliest || recommendations.bestAvailable || recommendations.lessBusy) && (
            <div className="p-3.5 rounded-2xl bg-[#EAF3FF]/70 border border-[#1267C5]/25 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#0B2D55]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1267C5]" />
                  <span>{isTa ? "ஸ்மார்ட் ஸ்லாட் பரிந்துரைகள்" : "Smart Slot Recommendations"}</span>
                </span>
                <span className="text-[#16A36A]">
                  {recommendations.totalOpen} {isTa ? "கவுண்டர்கள் காலி" : "desks open"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {recommendations.bestAvailable && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectDesk(
                        recommendations.bestAvailable!.timeSlot,
                        recommendations.bestAvailable!.seatLabel
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#1267C5] hover:text-white border border-[#1267C5]/40 text-xs font-extrabold text-[#0B2D55] transition-colors inline-flex items-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#E8A317]" />
                    <span>
                      {isTa ? "சிறந்த தேர்வு:" : "BEST AVAILABLE:"}{" "}
                      {recommendations.bestAvailable.timeSlot} • {recommendations.bestAvailable.seatLabel}
                    </span>
                  </button>
                )}
                {recommendations.earliest && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectDesk(recommendations.earliest!.timeSlot, recommendations.earliest!.seatLabel)
                    }
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#0B2D55] hover:text-white border border-slate-300 text-xs font-bold text-[#172B4D] transition-colors"
                  >
                    {isTa ? "விரைவான நேரம்:" : "EARLIEST:"} {recommendations.earliest.timeSlot} •{" "}
                    {recommendations.earliest.seatLabel}
                  </button>
                )}
                {recommendations.lessBusy && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectDesk(recommendations.lessBusy!.timeSlot, recommendations.lessBusy!.seatLabel)
                    }
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#16A36A] hover:text-white border border-emerald-300 text-xs font-bold text-[#16A36A] transition-colors"
                  >
                    {isTa ? "குறைந்த கூட்டம்:" : "ALL DESKS OPEN:"} {recommendations.lessBusy.timeSlot}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Time Filter & Desk Matrix */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {[
                  { id: "all", en: "All Times", ta: "அனைத்து நேரமும்" },
                  { id: "Morning", en: "Morning", ta: "காலை" },
                  { id: "Afternoon", en: "Afternoon", ta: "மதியம்" },
                  { id: "Evening", en: "Evening", ta: "மாலை" },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriodFilter(p.id as any)}
                    className={`px-3 py-1 rounded-lg font-bold border ${
                      periodFilter === p.id
                        ? "bg-[#0B2D55] text-white border-[#0B2D55]"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {isTa ? p.ta : p.en}
                  </button>
                ))}
              </div>
              {loadingSlots && (
                <span className="text-[11px] font-bold text-[#1267C5]">
                  {isTa ? "புதுப்பிக்கிறது..." : "Syncing availability..."}
                </span>
              )}
            </div>

            {/* 5-State Desk Legend matching spec */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700 bg-white px-3 py-2 rounded-xl border border-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 border-[#16A36A] bg-white inline-block" />
                {isTa ? "காலி (Green)" : "Available"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#E8A317] border border-amber-600 inline-block" />
                {isTa ? "உங்கள் Hold (Yellow)" : "Held by You (5m)"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-orange-200 border border-orange-500 inline-block" />
                {isTa ? "தற்காலிகமாகப் பூட்டப்பட்டது" : "Temporarily Unavailable"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-slate-300 border border-slate-400 inline-block" />
                {isTa ? "முன்பதிவானது" : "Booked"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-[#1267C5] inline-block" />
                {isTa ? "தேர்ந்தெடுத்தது" : "Selected"}
              </span>
            </div>

            {/* Desk Rows */}
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {activeGroups.map((group) => (
                <div key={group.period} className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {isTa ? `${group.period_ta} (${group.period})` : group.period}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.slots.map((timeSlot) => {
                      const passed = isSlotPassed(timeSlot);
                      return (
                        <div
                          key={timeSlot}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border ${
                            passed
                              ? "bg-slate-100 border-slate-200 opacity-55"
                              : "bg-white border-slate-200"
                          }`}
                        >
                          <span className="text-xs font-extrabold text-[#172B4D] whitespace-nowrap">
                            {timeSlot}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {seatLabels.map((seatLabel) => {
                              const key = `${timeSlot}|${seatLabel}|online`;
                              const isBooked = bookedKeys.has(key);
                              const isHeldByOther = heldByOthersKeys.has(key);
                              const isSelectedByMe =
                                selectedSlot?.timeSlot === timeSlot &&
                                selectedSlot?.seatLabel === seatLabel;
                              const isHeldByMe = isSelectedByMe && holdSecondsLeft > 0;

                              return (
                                <button
                                  key={seatLabel}
                                  type="button"
                                  disabled={passed || isBooked || isHeldByOther || !center}
                                  onClick={() => onSelectDesk(timeSlot, seatLabel)}
                                  className={`w-9 h-8 rounded-lg text-[11px] font-extrabold transition-all flex items-center justify-center ${
                                    passed || isBooked
                                      ? "bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed line-through"
                                      : isHeldByOther
                                      ? "bg-orange-100 text-orange-800 border border-orange-400 cursor-not-allowed"
                                      : isHeldByMe
                                      ? "bg-[#E8A317] text-[#0B2D55] border-2 border-[#1267C5] ring-2 ring-[#1267C5]/30 shadow-sm"
                                      : isSelectedByMe
                                      ? "bg-[#1267C5] text-white border-2 border-[#0B2D55]"
                                      : "bg-white text-[#16A36A] border-2 border-[#16A36A] hover:bg-emerald-50"
                                  }`}
                                >
                                  {seatLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* YOUR SLOT IS RESERVED Card (5-Min Server-Authoritative Hold) */}
      {selectedSlot && center && (
        <div className="rounded-2xl border-2 border-[#E8A317] bg-[#FFFBEB] p-4 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B2D55]">
              <Lock className="w-4 h-4 text-[#E8A317]" />
              <span>{isTa ? "உங்கள் ஸ்லாட் தற்காலிகமாகப் பூட்டப்பட்டது" : "YOUR SLOT IS RESERVED"}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B2D55] text-[#FFB800] text-xs font-extrabold tabular-nums">
              <Clock className="w-3.5 h-3.5 animate-pulse" />
              <span>
                {isTa ? "நேரம்:" : "Expires in:"} {formatCountdown(holdSecondsLeft)}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-amber-200">
              <div className="text-[10px] text-slate-500 font-bold">{isTa ? "தேதி" : "Date"}</div>
              <div className="font-extrabold text-[#172B4D]">{bookingDate}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-amber-200">
              <div className="text-[10px] text-slate-500 font-bold">{isTa ? "நேரம்" : "Time"}</div>
              <div className="font-extrabold text-[#172B4D]">{selectedSlot.timeSlot}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-amber-200">
              <div className="text-[10px] text-slate-500 font-bold">{isTa ? "கவுண்டர்" : "Desk"}</div>
              <div className="font-extrabold text-[#1267C5]">{selectedSlot.seatLabel}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-amber-200">
              <div className="text-[10px] text-slate-500 font-bold">{isTa ? "CSC மையம்" : "Centre"}</div>
              <div className="font-bold text-[#172B4D] truncate">{center.centerName}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onReleaseHold}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 text-xs font-bold"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>{isTa ? "ஸ்லாட்டை விடுவி" : "Release Slot"}</span>
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="px-5 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs font-extrabold transition-colors"
            >
              {isTa ? "முன்பதிவைத் தொடர்க →" : "Continue Booking →"}
            </button>
          </div>
        </div>
      )}

      {/* Step Footer Navigation */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          ← {isTa ? "மையத்திற்குத் திரும்பு" : "Back to Centres"}
        </button>
        {!selectedSlot && (
          <span className="text-[11px] font-semibold text-slate-500">
            {isTa ? "தொடர ஒரு பச்சை கவுண்டர் இருக்கையைத் தொடவும்" : "Select a green desk above to continue"}
          </span>
        )}
      </div>
    </div>
  );
};
