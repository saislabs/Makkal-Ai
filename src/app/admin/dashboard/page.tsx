"use client";

import React, { useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { DashboardStatCard } from "@/components/admin/DashboardStatCard";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { RecentActivityList } from "@/components/admin/RecentActivityList";
import { AdminFooter } from "@/components/admin/AdminFooter";
import Link from "next/link";
import {
  FileText,
  CheckCircle2,
  Clock,
  Star,
  MessageSquare,
  FileSpreadsheet,
  Download,
  Building2,
  Users,
  Megaphone,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  React.useEffect(() => {
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || `HTTP ${res.status}`);
        }
        if (json.data) setAnalyticsData(json.data);
      })
      .catch((err) => {
        setLoadError(err?.message || "Unable to fetch dashboard analytics.");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const counts = analyticsData?.counts;

  return (
    <div className="flex h-screen bg-[#F4F7FB] overflow-hidden">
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
          title="Admin & Governance Console"
          subtitle="Overview of MAKKAL AI Public Service Catalog"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {loadError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {loadError}
            </div>
          )}

          {/* DPI Blue Admin & Governance Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-[#0B3A75] via-[#00529B] to-[#005FB8] text-white p-5 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live Operations • Ephemeral AI RAG &amp; Verified Catalog Active</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Makkal AI Admin &amp; Governance Console
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                {isLoading || !counts
                  ? "Loading verified catalog metrics..."
                  : `Monitoring ${counts.publishedServices} published services (${counts.totalServices} total), ${counts.totalSchemes} state schemes, and ${counts.totalSources} verified portals. Zero citizen query history is stored.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/admin/updates"
                className="px-3.5 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Megaphone className="w-4 h-4 text-[#FFB800]" aria-hidden="true" />
                <span>Daily Updates</span>
              </Link>
              <a
                href="/api/admin/export?format=xlsx&resource=services"
                download
                className="px-3.5 h-10 rounded-xl bg-white hover:bg-blue-50 text-[#0B2D55] text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <Download className="w-4 h-4 text-[#00529B]" aria-hidden="true" />
                <span>Export Excel</span>
              </a>
              <Link
                href="/admin/services/import"
                className="px-3.5 h-10 rounded-xl bg-white hover:bg-blue-50 text-[#0B2D55] text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Upload Excel</span>
              </Link>
              <Link
                href="/admin/services"
                className="px-4 h-10 rounded-xl bg-[#D97706] hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <FileText className="w-4 h-4" />
                <span>Manage Services</span>
              </Link>
            </div>
          </div>

          {/* 4 Live Catalog Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              label="Published Services"
              value={isLoading || !counts ? "—" : counts.publishedServices}
              badgeText={counts ? `${counts.totalServices} Total` : undefined}
              icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
              iconBgColor="bg-emerald-50"
            />
            <DashboardStatCard
              label="Pending Verification"
              value={isLoading || !counts ? "—" : counts.pendingVerification}
              badgeText={
                counts
                  ? counts.pendingVerification > 0
                    ? "Needs Review"
                    : "All Verified"
                  : undefined
              }
              icon={<Clock className="w-5 h-5 text-[#00529B]" />}
              iconBgColor="bg-[#EAF3FF]"
            />
            <DashboardStatCard
              label="Welfare Schemes"
              value={isLoading || !counts ? "—" : counts.totalSchemes}
              badgeText="Verified Rules"
              icon={<Star className="w-5 h-5 text-purple-600" />}
              iconBgColor="bg-purple-50"
            />
            <DashboardStatCard
              label="Citizen Feedback"
              value={isLoading || !counts ? "—" : counts.totalFeedback}
              badgeText={
                counts
                  ? counts.pendingFeedback > 0
                    ? `${counts.pendingFeedback} Pending`
                    : "0 Pending"
                  : undefined
              }
              icon={<MessageSquare className="w-5 h-5 text-amber-600" />}
              iconBgColor="bg-amber-50"
            />
          </div>

          {/* Two-Column DPI Governance Panels: CSC Queue + Daily Visitors */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: Live CSC Customer Queue & Partner Approvals */}
            {analyticsData?.cscQueue && (
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#00529B] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0B2D55]">
                        Live CSC Customer Wait Queue &amp; Partner Approvals
                      </h3>
                      <p className="text-xs text-slate-500">
                        {analyticsData.cscQueue.waitingCustomersCount} waiting •{" "}
                        {analyticsData.cscQueue.inProgressCustomersCount} in service • Avg wait{" "}
                        <strong>{analyticsData.cscQueue.avgWaitMinutes} mins</strong> •{" "}
                        {analyticsData.cscQueue.pendingCenters} CSC login approvals pending
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/admin/csc"
                    className="px-3.5 py-2 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#FFB800]" />
                    <span>Open CSC Console</span>
                  </Link>
                </div>

                {analyticsData.cscQueue.liveQueue?.length > 0 ? (
                  <div className="space-y-2.5">
                    {analyticsData.cscQueue.liveQueue.slice(0, 4).map((q: any) => (
                      <div
                        key={q.bookingId}
                        className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#0B2D55] truncate">{q.customerName}</div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {q.serviceTitle_en} • {q.centerName}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                            q.waitMinutes >= 20
                              ? "bg-rose-100 text-rose-800"
                              : q.waitMinutes >= 10
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {q.waitMinutes}m
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-[#F8FAFC] border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    No active checked-in citizens waiting at counters right now.
                  </div>
                )}
              </div>
            )}

            {/* Right 5 Cols: Daily Website Visitors & Time Spent Analytics */}
            {analyticsData?.visitorAnalytics && (
              <div className={`${analyticsData?.cscQueue ? "lg:col-span-5" : "lg:col-span-12"} bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#0B2D55]">
                      Daily Website Visitors &amp; Time Spent
                    </h3>
                    <p className="text-xs text-slate-500">
                      Anonymous real-time engagement metrics
                    </p>
                  </div>
                  <Link
                    href="/admin/analytics"
                    className="px-3 py-1.5 rounded-lg bg-[#EAF3FF] hover:bg-blue-100 text-[#00529B] text-xs font-bold"
                  >
                    Full Analytics →
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-500">Today&apos;s Visitors</div>
                    <div className="text-2xl font-black text-[#0B2D55] mt-1">
                      {analyticsData.visitorAnalytics.todayVisitors}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#EAF3FF]/70 border border-blue-200">
                    <div className="text-[11px] font-bold text-[#00529B]">Avg Time Spent</div>
                    <div className="text-2xl font-black text-[#0B2D55] mt-1">
                      {analyticsData.visitorAnalytics.avgTimeSpentFormatted}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-[11px] font-bold text-emerald-700">Active Users Now</div>
                    <div className="text-2xl font-black text-emerald-900 mt-1">
                      {analyticsData.visitorAnalytics.activeVisitorsNow}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-[11px] font-bold text-amber-800">Today&apos;s Page Views</div>
                    <div className="text-2xl font-black text-amber-950 mt-1">
                      {analyticsData.visitorAnalytics.todayPageViews}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Charts & Real Audit Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <AdminCharts data={analyticsData?.catalogBreakdown} />
            </div>
            <div className="lg:col-span-5">
              <RecentActivityList activities={analyticsData?.recentActivities} />
            </div>
          </div>

          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
