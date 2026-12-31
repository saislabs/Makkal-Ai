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
              <strong>Privacy-Safe Analytics:</strong> Tracks anonymous daily visitor counts and aggregate time spent without storing PII or AI chat logs.
            </span>
          </div>

          {analytics?.visitorAnalytics && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Daily Visitors & Time Spent Overview
                  </h2>
                  <p className="text-xs text-slate-500">
                    7-day visitor volume, page views, and average session duration
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold text-slate-500">Visitors Today</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {analytics.visitorAnalytics.todayVisitors}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="text-xs font-bold text-[#0066CC]">Avg Time Spent</div>
                  <div className="text-2xl font-black text-[#07152D] mt-1">
                    {analytics.visitorAnalytics.avgTimeSpentFormatted}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs font-bold text-emerald-700">Active Now (3m)</div>
                  <div className="text-2xl font-black text-emerald-900 mt-1">
                    {analytics.visitorAnalytics.activeVisitorsNow}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-xs font-bold text-amber-800">Page Views Today</div>
                  <div className="text-2xl font-black text-amber-950 mt-1">
                    {analytics.visitorAnalytics.todayPageViews}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-700">
                    Last 7 Days Visitor & Duration Breakdown
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Visitors</th>
                        <th className="px-3 py-2">Views</th>
                        <th className="px-3 py-2">Avg Time (min)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(analytics.visitorAnalytics.dailySeries || []).map((d: any) => (
                        <tr key={d.date}>
                          <td className="px-3 py-2 font-semibold">{d.date}</td>
                          <td className="px-3 py-2 font-bold">{d.visitors}</td>
                          <td className="px-3 py-2">{d.pageViews}</td>
                          <td className="px-3 py-2 font-bold text-[#0066CC]">{d.avgMinutes}m</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-700">
                    Top Visited Pages Today
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {(analytics.visitorAnalytics.topPagesToday || []).length === 0 ? (
                      <div className="p-4 text-slate-500">No page views recorded today yet.</div>
                    ) : (
                      analytics.visitorAnalytics.topPagesToday.map((p: any) => (
                        <div key={p.path} className="px-4 py-2.5 flex items-center justify-between">
                          <span className="font-mono text-slate-800 truncate">{p.path}</span>
                          <span className="font-extrabold text-[#0066CC]">{p.visits} views</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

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
