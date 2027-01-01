"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function getOrCreateAnonymousSessionId(): string {
  try {
    const existing = sessionStorage.getItem("makkal_ai_anon_sid");
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem("makkal_ai_anon_sid", generated);
    return generated;
  } catch {
    return `sid-${Date.now()}`;
  }
}

export function SiteTelemetryTracker() {
  const pathname = usePathname() || "/";
  const lastPingRef = useRef<number>(Date.now());
  const sessionIdRef = useRef<string>("");

  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/csc/dashboard")) {
      return;
    }

    if (!sessionIdRef.current) {
      sessionIdRef.current = getOrCreateAnonymousSessionId();
    }

    const sid = sessionIdRef.current;
    lastPingRef.current = Date.now();

    // Defer initial telemetry ping slightly so it never competes with page hydration/critical data
    const initialTimer = setTimeout(() => {
      fetch("/api/public/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          path: pathname,
          deltaSeconds: 1,
          isNewPageView: true,
        }),
        keepalive: true,
      }).catch(() => {});
    }, 2500);

    const sendDuration = (useBeacon = false) => {
      const now = Date.now();
      const elapsedSec = Math.min(60, Math.max(0, Math.round((now - lastPingRef.current) / 1000)));
      if (elapsedSec < 2) return;
      lastPingRef.current = now;

      const payload = JSON.stringify({
        sessionId: sid,
        path: pathname,
        deltaSeconds: elapsedSec,
        isNewPageView: false,
      });

      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        try {
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon("/api/public/telemetry", blob);
          return;
        } catch {}
      }

      fetch("/api/public/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    };

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        sendDuration(false);
      }
    }, 45_000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        sendDuration(true);
      } else {
        lastPingRef.current = Date.now();
      }
    };

    const onPageHide = () => sendDuration(true);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      clearTimeout(initialTimer);
      sendDuration(true);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [pathname]);

  return null;
}
