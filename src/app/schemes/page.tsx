import React from "react";
import { SchemesDirectoryClient } from "@/components/public/SchemesDirectoryClient";
import { getPublicSchemesCatalog } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

export default async function SchemesPage() {
  let initialSchemes;
  try {
    initialSchemes = await getPublicSchemesCatalog();
  } catch {
    initialSchemes = undefined;
  }

  return <SchemesDirectoryClient initialSchemes={initialSchemes} />;
}
