"use client";

import React, { useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { DashboardStatCard } from "@/components/admin/DashboardStatCard";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { RecentActivityList } from "@/components/admin/RecentActivityList";
import { AdminFooter } from "@/components/admin/AdminFooter";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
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
          title="Dashboard"
          subtitle="Overview of MAKKAL AI Public Service Catalog"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          {loadError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {loadError}
            </div>
          )}
          {/* Operational Status Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>System Status:</strong> Ephemeral AI RAG & Verified Catalog Active. Zero citizen query history is stored.
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-200/60 text-emerald-900 px-2.5 py-0.5 rounded-full shrink-0">
              Live Catalog
            </span>
          </div>

          {/* Quick Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Tamil Nadu Public Service Catalog Governance
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isLoading || !counts
                  ? "Loading verified catalog metrics..."
                  : `Monitoring ${counts.publishedServices} published services (${counts.totalServices} total), ${counts.totalSchemes} state schemes, and ${counts.totalSources} verified portals.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/admin/updates">
                <Button variant="outline" size="sm" className="border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold flex items-center space-x-1.5 h-10 rounded-xl">
                  <Megaphone className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>Daily Updates</span>
                </Button>
              </Link>
              <a
                href="/api/admin/export?format=xlsx&resource=services"
                download
                className="inline-flex items-center space-x-1.5 px-3.5 h-10 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export Excel</span>
              </a>
              <Link href="/admin/services/import">
                <Button variant="outline" size="sm" className="border-slate-300 hover:border-primary text-slate-700 hover:text-primary font-bold flex items-center space-x-1.5 h-10 rounded-xl">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Upload Excel</span>
                </Button>
              </Link>
              <Link href="/admin/services">
                <Button variant="default" size="sm" className="bg-primary hover:bg-primary-light font-bold flex items-center space-x-1.5 h-10 rounded-xl">
                  <FileText className="w-4 h-4" />
                  <span>Manage Services</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Live Catalog Stat Cards (Zero Fake Numbers / Trends) */}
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
              icon={<Clock className="w-5 h-5 text-blue-600" />}
              iconBgColor="bg-blue-50"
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

          {/* Daily Website Visitors & Time Spent Analytics */}
          {analyticsData?.visitorAnalytics && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Daily Website Visitors & Time Spent (Anonymous)
                  </h3>
                  <p className="text-xs text-slate-500">
                    How many users visit MAKKAL AI per day and average time spent (zero personal data stored)
                  </p>
                </div>
                <Link
                  href="/admin/analytics"
                  className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0066CC] text-xs font-bold"
                >
                  Full Traffic Analytics →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Today&apos;s Visitors</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {analyticsData.visitorAnalytics.todayVisitors}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="text-[11px] font-bold text-[#0066CC]">Avg Time Spent</div>
                  <div className="text-2xl font-black text-[#07152D] mt-1">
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

          {/* Live CSC Customer Queue & Wait-Time Monitor */}
          {analyticsData?.cscQueue && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0066CC] flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      Live CSC Customer Wait Queue & Partner Approvals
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
                  className="px-4 py-2 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Building2 className="w-4 h-4 text-[#FFB800]" />
                  <span>Open CSC & Live Queue Monitor</span>
                </Link>
              </div>

              {analyticsData.cscQueue.liveQueue?.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {analyticsData.cscQueue.liveQueue.slice(0, 3).map((q: any) => (
                    <div
                      key={q.bookingId}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 truncate">{q.customerName}</div>
                        <div className="text-[11px] text-slate-600 truncate">{q.serviceTitle_en}</div>
                        <div className="text-[10px] text-slate-500 truncate">{q.centerName}</div>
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
              )}
            </div>
          )}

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
