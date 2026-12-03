"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { AdminKPIs } from "@/components/admin/AdminKPIs";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { ShieldCheck } from "lucide-react";

export default function AdminAnalyticsPage() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || `HTTP ${res.status}`);
        }
        if (json.data) setAnalytics(json.data);
      })
      .catch((err) => setLoadError(err?.message || "Failed to load catalog analytics."));
  }, []);

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 w-64">
            <AdminSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <AdminHeader
          title="Catalog Analytics & Readiness"
          subtitle="Live service verification coverage and departmental distribution"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />
        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {loadError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {loadError}
            </div>
          )}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs text-slate-700 flex items-center space-x-2.5">
            <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
            <span>
              <strong>Zero-Retention Mode:</strong> Citizen traffic, personal profiles, and AI chat logs are intentionally not tracked or stored. All metrics below reflect verified catalog data only.
            </span>
          </div>

          <AdminKPIs items={analytics?.kpis} />
          <div className="grid grid-cols-1 gap-6">
            <AdminCharts data={analytics?.catalogBreakdown} />
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
