import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardStatCardProps {
  label: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
  icon: React.ReactNode;
  iconBgColor?: string;
  badgeText?: string;
  className?: string;
}

export const DashboardStatCard: React.FC<DashboardStatCardProps> = ({
  label,
  value,
  change,
  trend = "up",
  icon,
  iconBgColor = "bg-blue-50",
  badgeText,
  className,
}) => {
  return (
    <div
      className={cn(
        "bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-3",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", iconBgColor)}>
          {icon}
        </div>
        {change && (
          <span
            className={cn(
              "flex items-center space-x-1 text-xs font-bold px-2 py-0.5 rounded-md",
              trend === "up" ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"
            )}
          >
            {trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{change}</span>
          </span>
        )}
        {badgeText && !change && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
            {badgeText}
          </span>
        )}
      </div>

      <div>
        <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {value}
        </div>
        <div className="text-xs font-semibold text-slate-500 mt-0.5">{label}</div>
      </div>
    </div>
  );
};
