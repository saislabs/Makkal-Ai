import { PublicCscCenter, SLOT_TIME_GROUPS } from "@/types/csc";

export interface SlotGroup {
  period: "Morning" | "Afternoon" | "Evening";
  period_ta: string;
  slots: string[];
}

export function parseTimeSlotMinutes(timeSlot: string): number {
  const m = timeSlot.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return -1;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const meridiem = m[3].toUpperCase();
  if (meridiem === "PM" && hh !== 12) hh += 12;
  if (meridiem === "AM" && hh === 12) hh = 0;
  return hh * 60 + mm;
}

export function formatMinutesToTimeSlot(totalMinutes: number): string {
  const clamped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${meridiem}`;
}

/** Current date YYYY-MM-DD and minutes-since-midnight in Asia/Kolkata (IST) */
export function getNowIST(): { dateStr: string; minutesOfDay: number } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const yyyy = map.year || String(now.getFullYear());
  const mm = map.month || String(now.getMonth() + 1).padStart(2, "0");
  const dd = map.day || String(now.getDate()).padStart(2, "0");
  const hh = parseInt(map.hour || "0", 10) % 24;
  const min = parseInt(map.minute || "0", 10);
  return { dateStr: `${yyyy}-${mm}-${dd}`, minutesOfDay: hh * 60 + min };
}

export function groupSlotsByPeriod(slots: string[]): SlotGroup[] {
  const morning: string[] = [];
  const afternoon: string[] = [];
  const evening: string[] = [];

  for (const slot of slots) {
    const mins = parseTimeSlotMinutes(slot);
    if (mins < 0) continue;
    if (mins < 12 * 60 + 30) morning.push(slot);
    else if (mins < 17 * 60) afternoon.push(slot);
    else evening.push(slot);
  }

  return (
    [
      { period: "Morning", period_ta: "காலை", slots: morning },
      { period: "Afternoon", period_ta: "மதியம்", slots: afternoon },
      { period: "Evening", period_ta: "மாலை", slots: evening },
    ] as SlotGroup[]
  ).filter((g) => g.slots.length > 0);
}

/**
 * Computes effective slot schedule for a CSC centre based on customTimeSlots,
 * openTime, closeTime, and slotDurationMinutes (skipping 1:00 PM - 2:00 PM lunch break).
 */
export function getEffectiveCenterSlotGroups(
  center?: Pick<PublicCscCenter, "openTime" | "closeTime" | "slotDurationMinutes" | "customTimeSlots"> | null
): SlotGroup[] {
  if (!center) {
    return SLOT_TIME_GROUPS.map((g) => ({
      period: g.period,
      period_ta: g.period_ta,
      slots: [...g.slots],
    }));
  }

  if (Array.isArray(center.customTimeSlots) && center.customTimeSlots.length > 0) {
    return groupSlotsByPeriod(center.customTimeSlots);
  }

  const openMins = parseTimeSlotMinutes(center.openTime || "09:30 AM");
  const closeMins = parseTimeSlotMinutes(center.closeTime || "06:30 PM");
  const step = Math.min(Math.max(center.slotDurationMinutes || 30, 15), 60);

  if (openMins < 0 || closeMins <= openMins) {
    return SLOT_TIME_GROUPS.map((g) => ({
      period: g.period,
      period_ta: g.period_ta,
      slots: [...g.slots],
    }));
  }

  const lunchStart = 13 * 60; // 01:00 PM
  const lunchEnd = 14 * 60; // 02:00 PM
  const generated: string[] = [];

  for (let m = openMins; m + step <= closeMins; m += step) {
    if (m >= lunchStart && m < lunchEnd) continue;
    generated.push(formatMinutesToTimeSlot(m));
  }

  if (generated.length === 0) {
    return SLOT_TIME_GROUPS.map((g) => ({
      period: g.period,
      period_ta: g.period_ta,
      slots: [...g.slots],
    }));
  }

  return groupSlotsByPeriod(generated);
}

export function isTimeSlotPassedIST(bookingDate: string, timeSlot: string, now?: { dateStr: string; minutesOfDay: number }): boolean {
  const cur = now || getNowIST();
  if (bookingDate < cur.dateStr) return true;
  if (bookingDate > cur.dateStr) return false;
  const slotMins = parseTimeSlotMinutes(timeSlot);
  if (slotMins < 0) return false;
  return slotMins <= cur.minutesOfDay + 15;
}
