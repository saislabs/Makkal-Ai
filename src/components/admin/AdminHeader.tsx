"use client";

import React from "react";
import Link from "next/link";
import { ClipboardList, Menu } from "lucide-react";

interface AdminHeaderProps {
  onToggleSidebar?: () => void;
  title: string;
  subtitle?: string;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onToggleSidebar,
  title,
  subtitle,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 z-10 shrink-0 shadow-[0_2px_10px_rgba(11,45,85,0.03)]">
      <div className="bg-[#0B2D55] text-white text-[10.5px] py-1 px-4 sm:px-8 flex items-center justify-between gap-2">
        <span className="font-semibold text-blue-100 truncate">
          MAKKAL AI • Digital Citizen &amp; CSC Governance Console
        </span>
      </div>
      <div className="h-16 px-4 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation sidebar"
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00529B]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-[#0B2D55] tracking-tight truncate">
              {title}
            </h1>
            {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
            <span>Independent • Live</span>
          </div>

          <Link
            href="/admin/audit-logs"
            aria-label="View Audit Logs"
            title="View Audit Logs"
            className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-[#EAF3FF] hover:text-[#00529B] hover:border-blue-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00529B]"
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
          </Link>

          <div className="flex items-center space-x-2.5 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-[#00529B] text-white flex items-center justify-center font-bold text-xs shadow-2xs" aria-hidden="true">
              AO
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-extrabold text-[#0B2D55] leading-tight">Admin Officer</div>
              <div className="text-[10px] text-slate-500">Platform Administrator</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
