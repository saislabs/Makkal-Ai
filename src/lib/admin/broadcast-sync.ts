"use client";

export function notifyAdminCatalogUpdated(kind?: string): void {
  if (typeof window === "undefined") return;
  const payload = { type: "sync", kind: kind || "all", at: Date.now() };
  try {
    window.dispatchEvent(new CustomEvent("makkal:catalog-updated", { detail: payload }));
  } catch {
    // Ignore event dispatch errors
  }
  try {
    localStorage.setItem("makkal_admin_last_sync", String(payload.at));
  } catch {
    // Ignore storage errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const bc = new BroadcastChannel("makkal-admin-sync");
      bc.postMessage(payload);
      bc.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}
