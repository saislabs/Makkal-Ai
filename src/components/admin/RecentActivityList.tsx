"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight, ClipboardList } from "lucide-react";

export interface LiveActivityItem {
  id: string;
  type: string;
  title: string;
  time: string;
  color: string;
}

export const RecentActivityList: React.FC<{ activities?: LiveActivityItem[] }> = ({
  activities,
}) => {
  const [items, setItems] = useState<LiveActivityItem[]>(activities || []);
  const [loading, setLoading] = useState(!activities);

  useEffect(() => {
    if (activities) {
      setItems(activities);
      setLoading(false);
      return;
    }

    fetch("/api/admin/analytics", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data?.recentActivities)) {
          setItems(json.data.recentActivities);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activities]);

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between space-y-4">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-base text-slate-900">Recent Admin Activity</h3>
            <p className="text-xs text-slate-500">Live platform audit log</p>
          </div>
          <Link
            href="/admin/audit-logs"
            className="text-xs font-bold text-secondary hover:text-secondary-dark flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-4 pt-3">
          {loading ? (
            <div className="text-xs text-slate-400 py-4">Loading recent audit events...</div>
          ) : items.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-slate-50 border border-slate-100 text-center space-y-1.5">
              <ClipboardList className="w-5 h-5 text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">
                No administrative edits logged yet
              </p>
              <p className="text-[11px] text-slate-400">
                Service updates, verifications, and approvals will appear here live.
              </p>
            </div>
          ) : (
            items.map((act) => (
              <div key={act.id} className="flex items-start space-x-3 text-xs">
                <span className={`w-2.5 h-2.5 rounded-full ${act.color} mt-1 shrink-0`} />
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 leading-snug">{act.title}</p>
                  <span className="text-[10px] text-slate-400">{act.time}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* System Status Banner */}
      <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-2.5 text-xs font-bold text-emerald-800">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>Zero-Retention Privacy Active • All Systems Operational</span>
      </div>
    </div>
  );
};
