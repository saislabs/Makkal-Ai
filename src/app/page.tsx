"use client";

import React from "react";
import { Header } from "@/components/public/Header";
import { Hero } from "@/components/public/Hero";
import { QuickAccessGrid } from "@/components/public/QuickAccessGrid";
import { PopularServicesGrid } from "@/components/public/PopularServicesGrid";
import { TrustSection } from "@/components/public/TrustSection";
import { Footer } from "@/components/public/Footer";

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main-content" className="flex-1 min-w-0">
        <Hero />
        <QuickAccessGrid />
        <PopularServicesGrid />
        <TrustSection />
      </main>
      <Footer />
    </div>
  );
}
