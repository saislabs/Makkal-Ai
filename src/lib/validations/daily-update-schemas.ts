import { z } from "zod";

function isSafeActionUrl(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const dailyUpdateCategoryEnum = z.enum([
  "daily_update",
  "opportunity_radar",
  "scam_alert",
  "smart_reminder",
  "my_district",
]);

export const dailyUpdateCreateSchema = z.object({
  category: dailyUpdateCategoryEnum,
  title_en: z.string().trim().min(4, "English title is required (min 4 chars)").max(180),
  title_ta: z.string().trim().min(2, "Tamil title is required").max(220),
  summary_en: z.string().trim().min(8, "English summary is required").max(600),
  summary_ta: z.string().trim().min(4, "Tamil summary is required").max(700),
  district: z.string().trim().min(2).max(60).default("All Tamil Nadu"),
  deadlineDate: z
    .string()
    .trim()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Deadline must be YYYY-MM-DD")
    .optional(),
  actionLabel_en: z.string().trim().max(60).optional(),
  actionLabel_ta: z.string().trim().max(80).optional(),
  actionUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeActionUrl, "Action URL must be a relative /path or valid https:// URL")
    .optional(),
  isPinned: z.boolean().optional().default(true),
  isPublished: z.boolean().optional().default(true),
});

export const dailyUpdatePatchSchema = dailyUpdateCreateSchema.partial();
