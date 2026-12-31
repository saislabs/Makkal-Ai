import React from "react";
import { parseLocaleParam } from "@/lib/seo/locale";

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  parseLocaleParam(lang);
  return <>{children}</>;
}
