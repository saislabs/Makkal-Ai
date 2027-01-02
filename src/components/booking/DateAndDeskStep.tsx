"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DateAvailabilitySummary, PublicCscCenter } from "@/types/csc";
import {
  getEffectiveCenterSlotGroups,
  getNowIST,
  isTimeSlotPassedIST,
} from "@/lib/utils/slot-timing";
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
  const [activeMobileSlot, setActiveMobileSlot] = useState<string | null>(null);
  const [nowIst, setNowIst] = useState(() => getNowIST());
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Keep IST clock fresh every 30s so past slots disable accurately in real time
  useEffect(() => {
    const t = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        setNowIst(getNowIST());
      }
    }, 30_000);
    return () => clearInterval(t);
  }, []);

  const calMap = useMemo(() => {
    const m = new Map<string, DateAvailabilitySummary>();
    calendarSummary.forEach((d) => m.set(d.date, d));
    return m;
  }, [calendarSummary]);

  const upcoming7 = useMemo(() => calendarSummary.slice(0, 7), [calendarSummary]);
  const todayStr = nowIst.dateStr;

  const isSlotPassed = React.useCallback(
    (timeSlot: string) => isTimeSlotPassedIST(bookingDate, timeSlot, nowIst),
    [bookingDate, nowIst]
  );

  const seatLabels = useMemo(() => {
    const count = Math.min(Math.max(center?.countersCount || 3, 1), 6);
    return Array.from({ length: count }, (_, i) => `V${i + 1}`);
  }, [center?.countersCount]);

  const allEffectiveGroups = useMemo(() => getEffectiveCenterSlotGroups(center), [center]);

  // Hide passed time slots and slots where every desk is already booked/approved
  const visibleAllGroups = useMemo(
    () =>
      allEffectiveGroups
        .map((grp) => ({
          ...grp,
          slots: grp.slots.filter((timeSlot) => {
            if (isSlotPassed(timeSlot)) return false;
            return seatLabels.some((s) => !bookedKeys.has(`${timeSlot}|${s}|online`));
          }),
        }))
        .filter((grp) => grp.slots.length > 0),
    [allEffectiveGroups, isSlotPassed, seatLabels, bookedKeys]
  );

  const activeGroups = useMemo(
    () => visibleAllGroups.filter((g) => periodFilter === "all" || g.period === periodFilter),
    [visibleAllGroups, periodFilter]
  );

  useEffect(() => {
    if (!activeMobileSlot) return;
    const stillVisible = visibleAllGroups.some((g) => g.slots.includes(activeMobileSlot));
    if (!stillVisible) {
      setActiveMobileSlot(null);
    }
  }, [activeMobileSlot, visibleAllGroups]);

  // Compute Smart Slot Recommendations strictly from this centre's effective schedule & live occupancy
  const recommendations = useMemo(() => {
    let earliest: { timeSlot: string; seatLabel: string } | null = null;
    let bestAvailable: { timeSlot: string; seatLabel: string; freeInSlot: number } | null = null;
    let lessBusy: { timeSlot: string; seatLabel: string; freeInSlot: number } | null = null;
    let totalOpen = 0;

    for (const grp of allEffectiveGroups) {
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
  }, [allEffectiveGroups, seatLabels, bookedKeys, heldByOthersKeys, isSlotPassed]);

  const nextAvailableDate = useMemo(
    () =>
      calendarSummary.find(
        (d) => d.date > bookingDate && (d.status === "available" || d.status === "limited") && d.availableDesks > 0
      ) || null,
    [calendarSummary, bookingDate]
  );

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
  const isSelectedHoliday =
    Boolean(center?.blockedDates?.includes(bookingDate)) || selectedDayInfo?.status === "holiday";

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Date Selection Header */}
      <div className="space-y-3 bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0B2D55] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#1267C5]" />
              <span>{isTa ? "தேதியைத் தேர்ந்தெடுக்கவும்" : "Choose Appointment Date"}</span>
            </div>
            {center && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                {center.openTime} – {center.closeTime} (IST) •{" "}
                {center.slotDurationMinutes || 30} {isTa ? "நிமிட ஸ்லாட்" : "min slot"}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMonthView((v) => !v)}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EAF3FF] text-xs font-bold text-[#1267C5] transition-colors"
          >
            {showMonthView
              ? isTa
                ? "7 நாட்கள் பார்வை"
                : "7-Day Strip"
              : isTa
              ? "முழு மாத நாட்காட்டி"
              : "Full Month"}
          </button>
        </div>

        {/* Date Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#16A36A]" />
            {isTa ? "காலி உள்ளது" : "Available"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#E8A317]" />
            {isTa ? "குறைவு" : "Limited"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            {isTa ? "விடுமுறை / இல்லை" : "Closed / Full"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#1267C5]" />
            {isTa ? "தேர்ந்தெடுத்தது" : "Selected"}
          </span>
        </div>

        {!showMonthView ? (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth snap-x pb-0.5">
            {upcoming7.map((d, idx) => {
              const dt = new Date(`${d.date}T00:00:00+05:30`);
              const dayLabel =
                idx === 0
                  ? isTa
                    ? "இன்று"
                    : "TODAY"
                  : idx === 1
                  ? isTa
                    ? "நாளை"
                    : "TOM"
                  : dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).toUpperCase();
              const monthLabel = dt
                .toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })
                .toUpperCase();
              const dateNum = dt.toLocaleDateString("en-IN", { day: "2-digit", timeZone: "Asia/Kolkata" });
              const isSelected = bookingDate === d.date;
              const disabled = d.status === "holiday" || d.status === "full";

              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeDate(d.date)}
                  className={`snap-start min-w-[74px] sm:min-w-[84px] px-2.5 py-2.5 rounded-2xl border text-center transition-all active:scale-95 shrink-0 flex flex-col items-center ${
                    isSelected
                      ? "bg-[#EAF3FF] lg:bg-[#1267C5] text-[#0B2D55] lg:text-white border-[#1267C5] ring-1 ring-[#1267C5] shadow-sm"
                      : disabled
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-70"
                      : "bg-white text-[#172B4D] border-slate-200 hover:border-[#008CFF]"
                  }`}
                >
                  <div className={`text-[10px] font-bold ${isSelected ? "text-[#1267C5] lg:text-amber-300" : "text-slate-500"}`}>
                    {dayLabel}
                  </div>
                  <div
                    className={`mt-1 w-8 h-8 rounded-xl flex items-center justify-center text-sm font-extrabold leading-none ${
                      isSelected
                        ? "bg-[#1267C5] text-white lg:bg-transparent lg:text-white"
                        : "text-[#0B2D55]"
                    }`}
                  >
                    {dateNum}
                  </div>
                  <div className="text-[10px] font-semibold opacity-80 mt-0.5">{monthLabel}</div>
                  <div className="mt-1 flex items-center justify-center gap-1 text-[9px] font-extrabold">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected
                          ? "bg-[#1267C5] lg:bg-white"
                          : d.status === "available"
                          ? "bg-[#16A36A]"
                          : d.status === "limited"
                          ? "bg-[#E8A317]"
                          : "bg-slate-400"
                      }`}
                    />
                    <span>
                      {d.status === "holiday"
                        ? isTa
                          ? "விடுமுறை"
                          : "Closed"
                        : d.availableDesks === 0
                        ? isTa
                          ? "இல்லை"
                          : "Full"
                        : isTa
                        ? `${d.availableDesks} காலி`
                        : `${d.availableDesks} open`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 p-3 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMonthCursor((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                aria-label="Previous month"
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-sm font-extrabold text-[#0B2D55]">
                {monthCursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
              </div>
              <button
                type="button"
                onClick={() => setMonthCursor((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                aria-label="Next month"
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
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
                    className={`min-h-[44px] sm:min-h-[48px] p-1 sm:p-1.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center ${
                      isSelected
                        ? "bg-[#1267C5] text-white border-[#1267C5] font-extrabold"
                        : isUnavailable
                        ? "bg-slate-100 text-slate-300 border-slate-100 cursor-not-allowed"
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
                        <span>{info.status === "holiday" ? (isTa ? "விடுமுறை" : "Off") : info.availableDesks}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Holiday or No-Remaining-Slots Notice */}
      {isSelectedHoliday ? (
        <div className="p-5 rounded-2xl bg-slate-100 border border-slate-300 text-xs text-slate-700 text-center font-semibold space-y-2">
          <p>
            {isTa
              ? "தேர்ந்தெடுத்த தேதி CSC மையத்தின் விடுமுறை நாளாகும். தயவுசெய்து வேறு தேதியைத் தேர்வு செய்யவும்."
              : "The selected CSC centre is closed/holiday on this date. Please choose another green date."}
          </p>
          {nextAvailableDate && (
            <button
              type="button"
              onClick={() => onChangeDate(nextAvailableDate.date)}
              className="px-4 py-2 rounded-xl bg-[#0B2D55] text-white text-xs font-extrabold"
            >
              {isTa ? `அடுத்த காலி தேதி: ${nextAvailableDate.date}` : `Jump to Next Available (${nextAvailableDate.date}) →`}
            </button>
          )}
        </div>
      ) : recommendations.totalOpen === 0 && !loadingSlots ? (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 text-center font-semibold space-y-2.5">
          <p>
            {isTa
              ? "இன்றைய அனைத்து ஸ்லாட் நேரங்களும் முடிந்துவிட்டன அல்லது நிரம்பியுள்ளன."
              : "All remaining appointment timings for this date have passed or are full."}
          </p>
          {nextAvailableDate && (
            <button
              type="button"
              onClick={() => onChangeDate(nextAvailableDate.date)}
              className="px-4 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs font-extrabold transition-colors"
            >
              {isTa
                ? `அடுத்த நாளுக்குச் செல் (${nextAvailableDate.date}) →`
                : `Switch to Next Open Date (${nextAvailableDate.date}) →`}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Smart Slot Recommendations Bar */}
          {(recommendations.earliest || recommendations.bestAvailable || recommendations.lessBusy) && (
            <div className="p-3.5 rounded-2xl bg-[#EAF3FF]/80 border border-[#1267C5]/25 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#0B2D55]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1267C5]" />
                  <span>{isTa ? "விரைவு ஸ்லாட் தேர்வு (1-தொடுதல் பூட்டல்)" : "Quick 1-Tap Slot Selection"}</span>
                </span>
                <span className="text-[#16A36A] px-2 py-0.5 rounded-full bg-white border border-emerald-200">
                  {recommendations.totalOpen} {isTa ? "காலி" : "open"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
                {recommendations.bestAvailable && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectDesk(
                        recommendations.bestAvailable!.timeSlot,
                        recommendations.bestAvailable!.seatLabel
                      )
                    }
                    className="min-h-[38px] px-3 py-2 rounded-xl bg-white hover:bg-[#1267C5] hover:text-white active:scale-[0.98] border border-[#1267C5]/40 text-xs font-extrabold text-[#0B2D55] transition-all inline-flex items-center justify-between sm:justify-start gap-1.5"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#E8A317] shrink-0" />
                      <span>
                        {isTa ? "சிறந்தது:" : "BEST:"} {recommendations.bestAvailable.timeSlot}
                      </span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-[#16A36A] text-[10px] font-black">
                      {isTa ? "இருக்கை" : "Desk"} {recommendations.bestAvailable.seatLabel}
                    </span>
                  </button>
                )}
                {recommendations.earliest &&
                  recommendations.earliest.timeSlot !== recommendations.bestAvailable?.timeSlot && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectDesk(recommendations.earliest!.timeSlot, recommendations.earliest!.seatLabel)
                      }
                      className="min-h-[38px] px-3 py-2 rounded-xl bg-white hover:bg-[#0B2D55] hover:text-white active:scale-[0.98] border border-slate-300 text-xs font-bold text-[#172B4D] transition-all inline-flex items-center justify-between sm:justify-start gap-1.5"
                    >
                      <span>
                        {isTa ? "விரைவானது:" : "EARLIEST:"} {recommendations.earliest.timeSlot}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0B2D55] text-[10px] font-black">
                        {isTa ? "இருக்கை" : "Desk"} {recommendations.earliest.seatLabel}
                      </span>
                    </button>
                  )}
              </div>
            </div>
          )}

          {/* Time Period Filter + Seat Legend */}
          <div className="space-y-3 bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="grid grid-cols-4 sm:inline-flex items-center gap-1.5 text-[11px] w-full sm:w-auto">
                {[
                  { id: "all", en: "All", ta: "அனைத்தும்" },
                  { id: "Morning", en: "Morning", ta: "காலை" },
                  { id: "Afternoon", en: "Afternoon", ta: "மதியம்" },
                  { id: "Evening", en: "Evening", ta: "மாலை" },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriodFilter(p.id as any)}
                    className={`min-h-[36px] px-2 sm:px-3 py-1 rounded-xl font-bold border text-center whitespace-nowrap transition-all active:scale-95 ${
                      periodFilter === p.id
                        ? "bg-[#0B2D55] text-white border-[#0B2D55] shadow-2xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {isTa ? p.ta : p.en}
                  </button>
                ))}
              </div>
              {loadingSlots && (
                <span className="text-[11px] font-bold text-[#1267C5] animate-pulse">
                  {isTa ? "புதுப்பிக்கிறது..." : "Syncing slots..."}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10.5px] font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border-2 border-[#16A36A] bg-white inline-block" />
                {isTa ? "காலி" : "Available"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#E8A317] border border-amber-600 inline-block" />
                {isTa ? "உங்கள் பூட்டல் (5 நிமி)" : "Held (5m)"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-orange-200 border border-orange-500 inline-block" />
                {isTa ? "பூட்டப்பட்டது" : "Held by Other"}
              </span>
            </div>

            {activeGroups.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-600">
                  {isTa
                    ? "இந்த நேரப் பிரிவில் காலி ஸ்லாட்கள் இல்லை."
                    : "No available slots remaining in this time period."}
                </p>
                <button
                  type="button"
                  onClick={() => setPeriodFilter("all")}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0B2D55] text-white text-xs font-bold"
                >
                  {isTa ? "அனைத்து நேரத்தையும் காட்டு" : "Show All Available Timings"}
                </button>
              </div>
            ) : (
              <>
                <p className="text-[11px] font-bold text-[#1267C5]">
                  {isTa
                    ? "நேரத்தைத் தேர்ந்தெடுத்து பச்சை நிற கவுண்டர் இருக்கையை (V1–V4) தொட்டால் 5 நிமிடம் லாக் ஆகி அடுத்த படிக்கு தானாகச் செல்லும்:"
                    : "Select a time slot & tap an available green desk (V1–V4) to lock your 5-min hold:"}
                </p>

                {/* Mobile & Tablet (< lg): Pill Grid + Inline Desk Picker (booked/approved slots hidden) */}
                <div className="lg:hidden space-y-4">
                  {activeGroups.map((group) => {
                    const chosenInGroup =
                      activeMobileSlot && group.slots.includes(activeMobileSlot)
                        ? activeMobileSlot
                        : selectedSlot && group.slots.includes(selectedSlot.timeSlot)
                        ? selectedSlot.timeSlot
                        : null;

                    const visibleChosenDesks = chosenInGroup
                      ? seatLabels.filter((s) => !bookedKeys.has(`${chosenInGroup}|${s}|online`))
                      : [];

                    return (
                      <div key={`m-${group.period}`} className="space-y-2.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          {isTa ? `${group.period_ta} (${group.period})` : group.period}
                        </div>

                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {group.slots.map((timeSlot) => {
                            const unbookedSeats = seatLabels.filter(
                              (s) => !bookedKeys.has(`${timeSlot}|${s}|online`)
                            );
                            const openSeats = unbookedSeats.filter(
                              (s) => !heldByOthersKeys.has(`${timeSlot}|${s}|online`)
                            );
                            const isPicked = chosenInGroup === timeSlot;
                            const isDisabled = openSeats.length === 0 || !center;

                            return (
                              <button
                                key={timeSlot}
                                type="button"
                                disabled={isDisabled}
                                onClick={() => {
                                  if (unbookedSeats.length === 1 && openSeats.length === 1) {
                                    onSelectDesk(timeSlot, openSeats[0]);
                                  } else {
                                    setActiveMobileSlot((prev) => (prev === timeSlot ? null : timeSlot));
                                  }
                                }}
                                className={`min-h-[44px] px-2 py-2 rounded-2xl border text-center transition-all active:scale-95 flex flex-col items-center justify-center ${
                                  isPicked
                                    ? "bg-[#0066CC] text-white border-[#0066CC] shadow-sm font-extrabold"
                                    : isDisabled
                                    ? "bg-orange-50 text-orange-700 border-orange-200 cursor-not-allowed font-semibold"
                                    : "bg-white text-[#0B2D55] border-slate-200 hover:border-[#0066CC] font-bold"
                                }`}
                              >
                                <span className="text-xs leading-tight whitespace-nowrap">{timeSlot}</span>
                                <span
                                  className={`text-[9.5px] font-semibold mt-0.5 ${
                                    isPicked
                                      ? "text-blue-100"
                                      : isDisabled
                                      ? "text-orange-700"
                                      : "text-[#16A36A]"
                                  }`}
                                >
                                  {isDisabled
                                    ? isTa
                                      ? "பூட்டப்பட்டது"
                                      : "Held"
                                    : `${openSeats.length} ${isTa ? "காலி" : "free"}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {chosenInGroup && visibleChosenDesks.length > 0 && (
                          <div className="p-3 rounded-2xl bg-[#EAF3FF]/80 border border-[#1267C5]/30 space-y-2 animate-fade-in">
                            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#0B2D55]">
                              <span>
                                {isTa
                                  ? `${chosenInGroup} — கவுண்டர் இருக்கையைத் தேர்வு செய்க`
                                  : `${chosenInGroup} — Choose Service Desk`}
                              </span>
                              <span className="text-[#1267C5]">{isTa ? "5 நிமி பூட்டல்" : "5m Hold"}</span>
                            </div>
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                              {visibleChosenDesks.map((seatLabel) => {
                                const key = `${chosenInGroup}|${seatLabel}|online`;
                                const isHeldByOther = heldByOthersKeys.has(key);
                                const isSelectedByMe =
                                  selectedSlot?.timeSlot === chosenInGroup &&
                                  selectedSlot?.seatLabel === seatLabel;
                                const isHeldByMe = isSelectedByMe && holdSecondsLeft > 0;

                                return (
                                  <button
                                    key={seatLabel}
                                    type="button"
                                    disabled={isHeldByOther || !center}
                                    onClick={() => onSelectDesk(chosenInGroup, seatLabel)}
                                    className={`min-h-[44px] px-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-95 flex items-center justify-center ${
                                      isHeldByOther
                                        ? "bg-orange-100 text-orange-800 border border-orange-400 cursor-not-allowed"
                                        : isHeldByMe
                                        ? "bg-[#E8A317] text-[#0B2D55] border-2 border-[#1267C5] shadow-sm"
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
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop (lg+): Multi-Desk Rows (booked/approved slots & desks hidden) */}
                <div className="hidden lg:block space-y-4 lg:max-h-[380px] lg:overflow-y-auto lg:pr-1">
                  {activeGroups.map((group) => (
                    <div key={group.period} className="space-y-2">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        {isTa ? `${group.period_ta} (${group.period})` : group.period}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {group.slots.map((timeSlot) => {
                          const visibleDesks = seatLabels.filter(
                            (s) => !bookedKeys.has(`${timeSlot}|${s}|online`)
                          );
                          const openCountInSlot = visibleDesks.filter(
                            (s) => !heldByOthersKeys.has(`${timeSlot}|${s}|online`)
                          ).length;

                          return (
                            <div
                              key={timeSlot}
                              className="p-3 rounded-xl border space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-2 transition-colors bg-slate-50/70 border-slate-200 hover:border-blue-300"
                            >
                              <div className="flex items-center justify-between sm:block">
                                <span className="text-xs font-extrabold text-[#172B4D] whitespace-nowrap">
                                  {timeSlot}
                                </span>
                                <span className="sm:hidden text-[10px] font-bold text-slate-500">
                                  {`${openCountInSlot} ${isTa ? "காலி" : "free"}`}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 min-[360px]:grid-cols-4 sm:flex items-center gap-1.5 justify-end">
                                {visibleDesks.map((seatLabel) => {
                                  const key = `${timeSlot}|${seatLabel}|online`;
                                  const isHeldByOther = heldByOthersKeys.has(key);
                                  const isSelectedByMe =
                                    selectedSlot?.timeSlot === timeSlot && selectedSlot?.seatLabel === seatLabel;
                                  const isHeldByMe = isSelectedByMe && holdSecondsLeft > 0;

                                  return (
                                    <button
                                      key={seatLabel}
                                      type="button"
                                      disabled={isHeldByOther || !center}
                                      onClick={() => onSelectDesk(timeSlot, seatLabel)}
                                      className={`min-w-[44px] min-h-[44px] sm:min-h-[40px] px-2.5 rounded-lg text-xs font-extrabold transition-all active:scale-90 flex items-center justify-center ${
                                        isHeldByOther
                                          ? "bg-orange-100 text-orange-800 border border-orange-400 cursor-not-allowed"
                                          : isHeldByMe
                                          ? "bg-[#E8A317] text-[#0B2D55] border-2 border-[#1267C5] ring-2 ring-[#1267C5]/30 shadow-sm"
                                          : isSelectedByMe
                                          ? "bg-[#1267C5] text-white border-2 border-[#0B2D55]"
                                          : "bg-white text-[#16A36A] border-2 border-[#16A36A] hover:bg-emerald-50 shadow-2xs"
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
              </>
            )}
          </div>
        </>
      )}

      {/* YOUR SLOT IS RESERVED Card */}
      {selectedSlot && center && (
        <div className="rounded-2xl border-2 border-[#E8A317] bg-[#FFFBEB] p-4 space-y-3 shadow-sm animate-scale-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B2D55]">
              <Lock className="w-4 h-4 text-[#E8A317]" />
              <span>{isTa ? "உங்கள் ஸ்லாட் பூட்டப்பட்டது" : "YOUR SLOT IS RESERVED"}</span>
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

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={onReleaseHold}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 text-xs sm:text-sm font-bold"
            >
              <Unlock className="w-4 h-4" />
              <span>{isTa ? "ஸ்லாட்டை விடுவி" : "Release Slot"}</span>
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B2D55] hover:bg-[#1267C5] text-white text-xs sm:text-sm font-extrabold transition-colors"
            >
              {isTa ? "குடிமகன் விவரங்களுக்குச் செல் →" : "Continue to Details →"}
            </button>
          </div>
        </div>
      )}

      {/* Step Footer Navigation */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-95 text-xs sm:text-sm font-bold text-slate-700 transition-all"
        >
          ← {isTa ? "மையத்திற்குத் திரும்பு" : "Back to Centres"}
        </button>
        {!selectedSlot && (
          <span className="text-[11px] font-semibold text-slate-500 text-right">
            {isTa ? "பச்சை இருக்கையைத் தொடவும்" : "Tap any green desk above"}
          </span>
        )}
      </div>
    </div>
  );
};
