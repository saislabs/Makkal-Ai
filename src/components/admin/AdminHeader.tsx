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
    <header className="h-20 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between z-10 shrink-0">
      <div className="flex items-center space-x-3">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation sidebar"
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
            {title}
          </h1>
          {subtitle && <p className="text-xs text-slate-600 truncate">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center space-x-3 sm:space-x-4 shrink-0">
        {/* Independent Platform Status Pill */}
        <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
          <span>Independent • Live</span>
        </div>

        {/* Audit Log Shortcut */}
        <Link
          href="/admin/audit-logs"
          aria-label="View Audit Logs"
          title="View Audit Logs"
          className="p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        >
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
        </Link>

        {/* Admin Profile Chip */}
        <div className="flex items-center space-x-2.5 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-xs shadow-sm" aria-hidden="true">
            A
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-bold text-slate-900 leading-tight">Admin Officer</div>
            <div className="text-[10px] text-slate-600">Platform Administrator</div>
          </div>
        </div>
      </div>
    </header>
  );
};
