"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { BrandLoader } from "./BrandLoader";

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);
  const [showSlowSpinner, setShowSlowSpinner] = useState(false);
  const slowNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slowFetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeSlowFetchesRef = useRef(0);

  const clearNavTimers = () => {
    if (slowNavTimerRef.current) {
      clearTimeout(slowNavTimerRef.current);
      slowNavTimerRef.current = null;
    }
    if (safetyNavTimerRef.current) {
      clearTimeout(safetyNavTimerRef.current);
      safetyNavTimerRef.current = null;
    }
  };

  useEffect(() => {
    clearNavTimers();
    setIsNavigating(false);
    setShowSlowSpinner(false);
  }, [pathname, searchParams]);

  // Monitor slow internal route transitions & slow background fetches (>650ms) without blocking FCP
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      const targetAttr = target.getAttribute("target");
      if (
        !href ||
        targetAttr === "_blank" ||
        href.startsWith("#") ||
        href.startsWith("http") ||
        href.startsWith("tel:") ||
        href.startsWith("mailto:")
      ) {
        return;
      }

      const currentUrl = window.location.pathname + window.location.search;
      if (href === currentUrl) return;

      clearNavTimers();
      setIsNavigating(true);

      // Only show fullscreen loader when navigation is genuinely slow (>2.5s)
      slowNavTimerRef.current = setTimeout(() => {
        setShowSlowSpinner(true);
      }, 2500);

      safetyNavTimerRef.current = setTimeout(() => {
        setIsNavigating(false);
        setShowSlowSpinner(false);
      }, 10000);
    };

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const url = typeof args[0] === "string" ? args[0] : (args[0] as Request)?.url || "";
      const isApiCall =
        url.startsWith("/api/") &&
        !url.includes("/api/auth/challenge") &&
        !url.includes("/api/ai/chat") &&
        !url.includes("/api/ai/feedback") &&
        !url.includes("/api/public/suggestions");

      if (!isApiCall) {
        return originalFetch(...args);
      }

      activeSlowFetchesRef.current += 1;
      if (!slowFetchTimerRef.current) {
        slowFetchTimerRef.current = setTimeout(() => {
          if (activeSlowFetchesRef.current > 0) {
            setShowSlowSpinner(true);
          }
        }, 2500);
      }

      try {
        return await originalFetch(...args);
      } finally {
        activeSlowFetchesRef.current = Math.max(0, activeSlowFetchesRef.current - 1);
        if (activeSlowFetchesRef.current === 0) {
          if (slowFetchTimerRef.current) {
            clearTimeout(slowFetchTimerRef.current);
            slowFetchTimerRef.current = null;
          }
          setShowSlowSpinner(false);
        }
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.fetch = originalFetch;
      clearNavTimers();
      if (slowFetchTimerRef.current) clearTimeout(slowFetchTimerRef.current);
    };
  }, []);

  if (!isNavigating && !showSlowSpinner) return null;

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-[90] h-[3px] bg-slate-200/40 overflow-hidden pointer-events-none">
        <div className="h-full w-2/3 bg-gradient-to-r from-[#0066CC] via-[#FFB800] to-[#0066CC] animate-pulse rounded-r-full" />
      </div>

      {showSlowSpinner && (
        <BrandLoader
          size="lg"
          fullscreen
          label="MAKKAL AI"
          sublabel="Loading data..."
        />
      )}
    </>
  );
}

export const NavigationProgress: React.FC = () => {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
};
