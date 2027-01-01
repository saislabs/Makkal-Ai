"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Hero } from "@/components/public/Hero";
import { QuickAccessGrid } from "@/components/public/QuickAccessGrid";
import { PopularServicesGrid } from "@/components/public/PopularServicesGrid";
import { DailyCitizenHub } from "@/components/public/DailyCitizenHub";
import {
  DistrictCscSpotlight,
  NeedHelpSupportBanner,
  PlatformBenefitsBand,
} from "@/components/public/CivicSpotlightSections";
import { TrustSection } from "@/components/public/TrustSection";
import { MobileTabletHomeView } from "@/components/public/MobileTabletHomeView";
import type { LiveHomePayload } from "@/lib/services/home-payload";

interface HomeLiveClientProps {
  initialPayload: LiveHomePayload;
}

export const HomeLiveClient: React.FC<HomeLiveClientProps> = ({ initialPayload }) => {
  const [payload, setPayload] = useState<LiveHomePayload>(initialPayload);

  const mountTimeRef = React.useRef<number>(Date.now());

  useEffect(() => {
    setPayload(initialPayload);
    mountTimeRef.current = Date.now();
  }, [initialPayload]);

  const syncLive = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/live-home?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      if (json?.success && json.data) {
        setPayload(json.data as LiveHomePayload);
      }
    } catch {
      // Silent retry on next poll/focus
    }
  }, []);

  useEffect(() => {
    // Only refetch immediately if an Admin upload occurred in another tab right around SSR render
    try {
      const lastAdminSync = Number(localStorage.getItem("makkal_admin_last_sync") || "0");
      if (lastAdminSync > mountTimeRef.current - 5_000) {
        syncLive();
      }
    } catch {
      // Ignore storage failures
    }

    const onFocusOrVisible = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        syncLive();
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === "makkal_admin_last_sync") {
        syncLive();
      }
    };

    window.addEventListener("focus", onFocusOrVisible);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("makkal-admin-sync");
        bc.onmessage = () => syncLive();
      } catch {
        bc = null;
      }
    }

    const timer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        syncLive();
      }
    }, 45_000);

    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      bc?.close();
      clearInterval(timer);
    };
  }, [syncLive]);

  return (
    <>
      {/* Dedicated Mobile & Tablet App Experience (< lg) */}
      <MobileTabletHomeView payload={payload} />

      {/* Existing Desktop & Laptop Layout (lg+, untouched) */}
      <div className="hidden lg:block">
        <Hero initialQuickChips={payload.quickChips} metrics={payload.heroMetrics} />
        <QuickAccessGrid
          initialCategories={payload.categories}
          initialServices={payload.services}
          initialSchemes={payload.schemes}
        />
        <PopularServicesGrid
          initialServices={payload.services}
          initialCategories={payload.categories}
          initialSchemes={payload.schemes}
        />
        <DistrictCscSpotlight centers={payload.centers} />
        <PlatformBenefitsBand />
        <DailyCitizenHub
          initialUpdates={payload.dailyUpdates}
          initialServices={payload.services}
          initialSchemes={payload.schemes}
        />
        <NeedHelpSupportBanner />
        <TrustSection />
      </div>
    </>
  );
};
