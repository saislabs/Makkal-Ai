"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { ClipboardList } from "lucide-react";

interface AuditEntry {
  id: string;
  adminEmail: string;
  actionType: string;
  collectionName: string;
  documentId: string;
  timestamp: string;
  details?: string;
  actionResult: string;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    fetch("/api/admin/audit-logs?limit=50", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setLogs(json.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getDotColor = (action: string) => {
    if (action === "CREATE" || action === "PUBLISH" || action === "VERIFY") return "bg-emerald-500";
    if (action === "LOGIN" || action === "LOGOUT") return "bg-blue-500";
    if (action === "DELETE" || action === "ARCHIVE") return "bg-rose-500";
    return "bg-amber-500";
  };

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
          title="Audit Logs"
          subtitle="Live administrative actions and verification records"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />
        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 min-w-0">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Loading audit logs...
              </div>
            ) : logs.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">No audit entries recorded yet</div>
                <p className="text-xs text-slate-400">
                  Administrative actions such as service verification, publishing, and updates will appear here.
                </p>
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3 text-xs">
                    <span className={`w-3 h-3 rounded-full ${getDotColor(log.actionType)} shrink-0`} />
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {log.details || `${log.actionType} on ${log.collectionName}`}
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        Action: {log.actionType} • Collection: {log.collectionName} ({log.actionResult})
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>

          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
