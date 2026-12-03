"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Plus, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import type { GovernmentService } from "@/types/service";

export default function AdminGuidesPage() {
  const [services, setServices] = useState<GovernmentService[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    fetch("/api/admin/services?pageSize=200", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setServices(json.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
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
          title="Application Guides"
          subtitle="Step-by-step citizen walkthroughs synced with the live service catalog"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />
        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Step Walkthroughs</h2>
              <p className="text-xs text-slate-500">
                {loading
                  ? "Loading service walkthroughs..."
                  : `${services.length} guides loaded from live catalog`}
              </p>
            </div>
            <Link href="/admin/services">
              <Button variant="default" size="sm" className="bg-primary hover:bg-primary-light">
                <Plus className="w-4 h-4 mr-1.5" />
                <span>Manage in Service Editor</span>
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((srv) => (
              <div key={srv.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-slate-900 text-sm">{srv.title_en}</h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 shrink-0">
                    {srv.steps?.length || 0} Steps
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-tamil">{srv.title_ta}</div>
                <p className="text-xs text-slate-600 line-clamp-2">{srv.short_desc_en}</p>
                <div className="pt-2 flex items-center justify-between text-xs">
                  <Link href={`/services/${srv.slug}`} target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline font-bold flex items-center space-x-1">
                    <span>Preview Guide</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <Link href="/admin/services" className="text-slate-500 hover:text-slate-800 font-semibold">
                    Edit Steps
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
