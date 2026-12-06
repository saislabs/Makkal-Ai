import { sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";
import type { ApplicationStep } from "@/types/service";

function stripLeadingStepMarker(text: string): string {
  return text
    .replace(/^(?:step\s*\d+\s*[:.)\-–]|\(\d{1,2}\)\s*|\d{1,2}[.)]\s+|[-•*]\s+)/i, "")
    .trim();
}

/**
 * Splits procedure text exported or pasted from Excel/CSV into clean individual steps.
 * Supports newlines, semicolons, Unicode/ASCII arrows (`→`, `->`, `=>`, `»`), and inline numbered lists.
 */
export function splitProcedureSteps(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.flatMap((item) => splitProcedureSteps(item));
  }
  if (!input || typeof input !== "string") return [];

  const cleaned = sanitizeText(input);
  if (!cleaned) return [];

  // 1. Split first on newlines or semicolons
  const roughLines = cleaned
    .split(/(?:\r?\n|;)+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const steps: string[] = [];

  for (const line of roughLines) {
    // 2. Split on arrows (`→`, `->`, `=>`, `»`)
    const arrowParts = line
      .split(/\s*(?:\u2192|->|=>|»)\s*/g)
      .map((part) => part.trim())
      .filter(Boolean);

    for (const part of arrowParts) {
      // 3. Split inline numbered steps like "1. Login 2. Upload 3. Submit" when multiple appear on one line
      const inlineParts = part
        .split(/\s+(?=(?:Step\s+\d{1,2}\s*[:.)\-]|\(\d{1,2}\)|\d{1,2}[.)]\s+[A-Za-z\u0B80-\u0BFF]))/gi)
        .map((p) => stripLeadingStepMarker(sanitizeText(p)))
        .filter((p) => p.length > 0);

      for (const s of inlineParts) {
        steps.push(s);
      }
    }
  }

  return steps;
}

/**
 * Creates a concise readable title for a procedure step without cutting words in half.
 */
export function makeConciseStepTitle(stepText: string, maxLength = 72): string {
  const normalized = stripLeadingStepMarker(sanitizeText(stepText)).replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace > 24) {
    return `${sliced.slice(0, lastSpace)}…`;
  }
  return `${sliced}…`;
}

/**
 * Normalizes stored ApplicationStep[] arrays at read/display time so legacy single-blob
 * arrow-delimited procedures also render cleanly as multi-step procedures.
 */
export function normalizeApplicationSteps(
  steps: ApplicationStep[] | undefined,
  fallbackActionUrl?: string
): ApplicationStep[] {
  if (!Array.isArray(steps) || steps.length === 0) return [];

  const normalized: ApplicationStep[] = [];
  const safeFallbackUrl = fallbackActionUrl ? sanitizeUrl(fallbackActionUrl) || undefined : undefined;

  for (const rawStep of steps) {
    const enSource = rawStep.desc_en || rawStep.title_en || "";
    const taSource = rawStep.desc_ta || rawStep.title_ta || "";

    const enParts = splitProcedureSteps(enSource);
    const taParts = splitProcedureSteps(taSource);

    if (enParts.length <= 1 && taParts.length <= 1) {
      const enText = enParts[0] || sanitizeText(rawStep.desc_en || rawStep.title_en);
      const taText = taParts[0] || sanitizeText(rawStep.desc_ta || rawStep.title_ta) || enText;
      const stepUrl = rawStep.action_url ? sanitizeUrl(rawStep.action_url) || undefined : undefined;
      normalized.push({
        step: normalized.length + 1,
        title_en: rawStep.title_en && !/[\u2192;\n]|->/.test(rawStep.title_en)
          ? makeConciseStepTitle(rawStep.title_en, 72)
          : makeConciseStepTitle(enText, 72),
        title_ta: rawStep.title_ta && !/[\u2192;\n]|->/.test(rawStep.title_ta)
          ? makeConciseStepTitle(rawStep.title_ta, 84)
          : makeConciseStepTitle(taText, 84),
        desc_en: enText,
        desc_ta: taText,
        is_online: rawStep.is_online,
        ...(stepUrl ? { action_url: stepUrl } : {}),
      });
      continue;
    }

    const count = Math.max(enParts.length, taParts.length);
    const baseActionUrl =
      (rawStep.action_url ? sanitizeUrl(rawStep.action_url) || undefined : undefined) ||
      safeFallbackUrl;

    for (let i = 0; i < count; i++) {
      const enText = enParts[i] || taParts[i] || "";
      const taText = taParts[i] || enParts[i] || "";
      const isOfflinePhrase = /\b(?:offline|vao|taluk|camp|in-person|counter)\b/i.test(enText);
      const stepIsOnline = rawStep.is_online && !isOfflinePhrase;
      const attachUrl = i === 0 && stepIsOnline ? baseActionUrl : undefined;

      normalized.push({
        step: normalized.length + 1,
        title_en: makeConciseStepTitle(enText, 72),
        title_ta: makeConciseStepTitle(taText, 84),
        desc_en: enText,
        desc_ta: taText,
        is_online: stepIsOnline,
        ...(attachUrl ? { action_url: attachUrl } : {}),
      });
    }
  }

  return normalized;
}
