"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Star, MessageSquare, FileText } from "lucide-react";

export interface LiveKPIItem {
  label: string;
  label_ta?: string;
  value: string;
  badge?: string;
  color?: string;
}

export const AdminKPIs: React.FC<{ items?: LiveKPIItem[] }> = ({ items }) => {
  const [kpis, setKpis] = useState<LiveKPIItem[]>(items || []);
  const [loading, setLoading] = useState(!items);

  useEffect(() => {
    if (items) {
      setKpis(items);
      setLoading(false);
      return;
    }

    fetch("/api/admin/analytics", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data?.kpis)) {
          setKpis(json.data.kpis);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [items]);

  const getIcon = (label: string) => {
    if (label.includes("Published") || label.includes("Services")) {
      return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
    }
    if (label.includes("Pending")) {
      return <Clock className="w-5 h-5 text-blue-600" />;
    }
    if (label.includes("Schemes")) {
      return <Star className="w-5 h-5 text-purple-600" />;
    }
    if (label.includes("Feedback")) {
      return <MessageSquare className="w-5 h-5 text-amber-600" />;
    }
    return <FileText className="w-5 h-5 text-blue-600" />;
  };

  const getBg = (label: string) => {
    if (label.includes("Published") || label.includes("Services")) return "bg-emerald-50";
    if (label.includes("Pending")) return "bg-blue-50";
    if (label.includes("Schemes")) return "bg-purple-50";
    if (label.includes("Feedback")) return "bg-amber-50";
    return "bg-slate-50";
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-3 animate-pulse"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100" />
            <div className="h-7 w-16 rounded bg-slate-100" />
            <div className="h-3 w-28 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {kpis.map((kpi, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className={`w-10 h-10 rounded-xl ${getBg(kpi.label)} flex items-center justify-center`}>
              {getIcon(kpi.label)}
            </div>
            {kpi.badge && (
              <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md">
                {kpi.badge}
              </span>
            )}
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {kpi.value}
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              {kpi.label}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
