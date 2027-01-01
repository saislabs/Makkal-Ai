import React from "react";
import { Header } from "@/components/public/Header";
import { HomeLiveClient } from "@/components/public/HomeLiveClient";
import { Footer } from "@/components/public/Footer";
import { getLiveHomePayload, type LiveHomePayload } from "@/lib/services/home-payload";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let payload: LiveHomePayload;
  try {
    payload = await getLiveHomePayload();
  } catch {
    payload = {
      services: [],
      schemes: [],
      categories: [],
      centers: [],
      dailyUpdates: [],
      quickChips: [],
      heroMetrics: {
        servicesCount: 0,
        schemesCount: 0,
        centersCount: 0,
        districtsCount: 1,
        dailyUpdatesCount: 0,
      },
    };
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main-content" className="flex-1 min-w-0">
        <HomeLiveClient initialPayload={payload} />
      </main>
      <Footer />
    </div>
  );
}
