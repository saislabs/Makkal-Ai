import React from "react";
import { safeJsonLd } from "@/lib/security/sanitize";

export function JsonLdScript({ data }: { data: Record<string, any> | null }) {
  if (!data) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  );
}
