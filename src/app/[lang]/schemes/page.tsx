import React from "react";
import type { Metadata } from "next";
import { SchemesDirectoryClient } from "@/components/public/SchemesDirectoryClient";
import { getPublicSchemesCatalog } from "@/lib/services/public-catalog";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/schemes",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Tamil Nadu Government Welfare Schemes Directory",
    titleTa: "தமிழ்நாடு அரசு நலத்திட்டங்கள் பட்டியல்",
    descEn: "Explore verified Tamil Nadu welfare schemes including Kalaignar Magalir Urimai Thittam, Pudhumai Penn, and Tamil Pudhalvan.",
    descTa: "கலைஞர் மகளிர் உரிமைத் திட்டம், புதுமைப் பெண் மற்றும் தமிழ்ப் புதல்வன் திட்டங்களின் தகுதி & பயன்கள்.",
  });
}

export default async function LocalizedSchemesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  parseLocaleParam(lang);
  let initialSchemes;
  try {
    initialSchemes = await getPublicSchemesCatalog();
  } catch {
    initialSchemes = undefined;
  }
  return <SchemesDirectoryClient initialSchemes={initialSchemes} />;
}
