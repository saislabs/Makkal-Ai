export type DailyUpdateCategory =
  | "daily_update"
  | "opportunity_radar"
  | "scam_alert"
  | "smart_reminder"
  | "my_district";

export interface DailyUpdateRecord {
  id: string;
  category: DailyUpdateCategory;
  title_en: string;
  title_ta: string;
  summary_en: string;
  summary_ta: string;
  district: string; // "All Tamil Nadu" or specific TN district
  deadlineDate?: string; // YYYY-MM-DD (optional for reminders/deadlines)
  actionLabel_en?: string;
  actionLabel_ta?: string;
  actionUrl?: string; // internal /... or verified https://...
  isPinned: boolean;
  isPublished: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const DAILY_UPDATE_CATEGORY_META: Record<
  DailyUpdateCategory,
  {
    label_en: string;
    label_ta: string;
    badgeColor: string;
  }
> = {
  daily_update: {
    label_en: "Daily Govt Update",
    label_ta: "தினசரி அரசு அறிவிப்பு",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
  },
  opportunity_radar: {
    label_en: "Opportunity Radar",
    label_ta: "வேலை & கல்வி வாய்ப்பு",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  scam_alert: {
    label_en: "Scam Alert",
    label_ta: "போலி லிங்க் எச்சரிக்கை",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
  },
  smart_reminder: {
    label_en: "Smart Reminder",
    label_ta: "கடைசி தேதி நினைவூட்டல்",
    badgeColor: "bg-amber-100 text-amber-900 border-amber-300",
  },
  my_district: {
    label_en: "District Alert",
    label_ta: "மாவட்ட அறிவிப்பு",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
};
