import React from "react";
import { Header } from "@/components/public/Header";
import { Hero } from "@/components/public/Hero";
import { QuickAccessGrid } from "@/components/public/QuickAccessGrid";
import { PopularServicesGrid } from "@/components/public/PopularServicesGrid";
import { TrustSection } from "@/components/public/TrustSection";
import { Footer } from "@/components/public/Footer";
import { getPublicServicesCatalog } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialServices;
  try {
    const result = await getPublicServicesCatalog({ page: 1, pageSize: 50, includeUpcoming: false });
    initialServices = result.services;
  } catch {
    initialServices = undefined;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main-content" className="flex-1 min-w-0">
        <Hero />
        <QuickAccessGrid />
        <PopularServicesGrid initialServices={initialServices} />
        <TrustSection />
      </main>
      <Footer />
    </div>
  );
}
