"use client";

import React, { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export interface CatalogBreakdownItem {
  department: string;
  published: number;
  total: number;
}

function formatDepartmentAxisLabel(value: string): string {
  const cleaned = String(value || "")
    .replace(/\bDepartment\b/gi, "Dept")
    .replace(/\band\b/gi, "&")
    .trim();
  return cleaned.length > 14 ? `${cleaned.slice(0, 13)}…` : cleaned;
}

export const AdminCharts: React.FC<{ data?: CatalogBreakdownItem[] }> = ({ data }) => {
  const [mounted, setMounted] = useState(false);
  const [chartData, setChartData] = useState<CatalogBreakdownItem[]>(data || []);
  const [loading, setLoading] = useState(!data);

  useEffect(() => {
    setMounted(true);
    if (data) {
      setChartData(data);
      setLoading(false);
      return;
    }

    fetch("/api/admin/analytics", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data?.catalogBreakdown)) {
          setChartData(json.data.catalogBreakdown);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [data]);

  if (!mounted || loading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm h-80 flex items-center justify-center text-xs text-slate-400">
        Loading live catalog metrics...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div>
          <h3 className="font-extrabold text-base text-slate-900">Verified Services by Department</h3>
          <p className="text-xs text-slate-500">
            Live catalog coverage across Tamil Nadu administrative bodies (zero citizen tracking)
          </p>
        </div>
        <div className="flex items-center space-x-2 text-xs font-semibold shrink-0">
          <span className="w-3 h-3 rounded-full bg-secondary inline-block" />
          <span className="text-slate-600">Published Services</span>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-400">
          No catalog entries available yet.
        </div>
      ) : (
        <div className="h-72 sm:h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 14, left: -18, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis
                dataKey="department"
                tickFormatter={formatDepartmentAxisLabel}
                tick={{ fontSize: 10, fill: "#64748B" }}
                angle={-32}
                textAnchor="end"
                height={74}
                tickMargin={6}
                axisLine={false}
                tickLine={false}
                interval={0}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0A1B38",
                  borderRadius: "12px",
                  border: "none",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="published" name="Published" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
