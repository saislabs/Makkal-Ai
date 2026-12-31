"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [showTopBar, setShowTopBar] = useState(false);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (delayTimerRef.current) {
      clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  useEffect(() => {
    clearTimers();
    setShowTopBar(false);
  }, [pathname, searchParams]);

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

      clearTimers();
      // Only show slim top progress hairline when navigation takes longer than 180ms
      delayTimerRef.current = setTimeout(() => {
        setShowTopBar(true);
      }, 180);

      safetyTimerRef.current = setTimeout(() => {
        setShowTopBar(false);
      }, 5000);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearTimers();
    };
  }, []);

  if (!showTopBar) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[90] h-[2.5px] bg-slate-200/30 overflow-hidden pointer-events-none"
    >
      <div className="h-full w-2/3 bg-gradient-to-r from-[#0066CC] via-[#FFB800] to-[#0066CC] animate-pulse rounded-r-full" />
    </div>
  );
}

export const NavigationProgress: React.FC = () => {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
};
