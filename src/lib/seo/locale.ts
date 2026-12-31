import { notFound } from "next/navigation";
import type { SupportedLocale } from "@/types/seo";

export function parseLocaleParam(raw: string): SupportedLocale {
  if (raw === "ta" || raw === "en") return raw;
  notFound();
}
