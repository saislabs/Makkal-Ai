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
        "bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:border-[#00529B]/40 transition-colors space-y-3",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-500">{label}</div>
        {change ? (
          <span
            className={cn(
              "flex items-center space-x-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full",
              trend === "up" ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"
            )}
          >
            {trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{change}</span>
          </span>
        ) : badgeText ? (
          <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#00529B]">
            {badgeText}
          </span>
        ) : (
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", iconBgColor)}>
            {icon}
          </div>
        )}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="text-2xl sm:text-3xl font-black text-[#0B2D55] tracking-tight">
          {value}
        </div>
        {(change || badgeText) && (
          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", iconBgColor)}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};
