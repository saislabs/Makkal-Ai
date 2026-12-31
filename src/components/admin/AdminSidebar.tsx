"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  FileSpreadsheet,
  Star,
  Layers,
  Building,
  Files,
  ListOrdered,
  Globe,
  Bot,
  MessageSquare,
  BarChart3,
  ClipboardList,
  Settings,
  LogOut,
  X,
  Building2,
  TrendingUp,
  Megaphone,
} from "lucide-react";

interface AdminSidebarProps {
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ onCloseMobile }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [counts, setCounts] = React.useState<{
    totalServices?: number;
    totalSchemes?: number;
    totalSources?: number;
    totalFeedback?: number;
    pendingCscApprovals?: number;
    waitingCustomersCount?: number;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    const loadCounts = () => {
      fetch("/api/admin/analytics", { cache: "no-store" })
        .then((res) => {
          if (res.status === 401) {
            localStorage.removeItem("makkal_ai_admin_auth");
            localStorage.removeItem("makkal_ai_admin_user");
            fetch("/api/auth/logout", { method: "POST" })
              .catch(() => {})
              .finally(() => {
                router.replace("/admin/login");
                router.refresh();
              });
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then((json) => {
          if (active && json?.success && json.data?.counts) {
            setCounts(json.data.counts);
          }
        })
        .catch(() => {});
    };
    loadCounts();
    window.addEventListener("makkal:catalog-updated", loadCounts);
    return () => {
      active = false;
      window.removeEventListener("makkal:catalog-updated", loadCounts);
    };
  }, [router]);

  const menuItems = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/admin/updates",
      label: "Daily Updates & Alerts",
      icon: Megaphone,
      badge: "Daily",
    },
    {
      href: "/admin/services",
      label: "Services",
      icon: FileText,
      badge: counts?.totalServices !== undefined ? String(counts.totalServices) : undefined,
    },
    {
      href: "/admin/services/import",
      label: "Bulk Service Import",
      icon: FileSpreadsheet,
      badge: "Excel",
    },
    {
      href: "/admin/csc",
      label: "CSC Centers & Queue",
      icon: Building2,
      badge:
        counts?.pendingCscApprovals || counts?.waitingCustomersCount
          ? `${counts?.pendingCscApprovals || 0}P/${counts?.waitingCustomersCount || 0}W`
          : undefined,
    },
    {
      href: "/admin/schemes",
      label: "Schemes",
      icon: Star,
      badge: counts?.totalSchemes !== undefined ? String(counts.totalSchemes) : undefined,
    },
    { href: "/admin/categories", label: "Categories", icon: Layers },
    { href: "/admin/departments", label: "Departments", icon: Building },
    { href: "/admin/documents", label: "Documents", icon: Files },
    { href: "/admin/guides", label: "Application Guides", icon: ListOrdered },
    {
      href: "/admin/sources",
      label: "Government Sources",
      icon: Globe,
      badge: counts?.totalSources !== undefined ? String(counts.totalSources) : undefined,
    },
    { href: "/admin/knowledge-base", label: "AI Knowledge Base", icon: Bot },
    {
      href: "/admin/feedback",
      label: "Citizen Feedback",
      icon: MessageSquare,
      badge: counts?.totalFeedback !== undefined ? String(counts.totalFeedback) : undefined,
    },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/seo", label: "SEO & AEO Growth", icon: TrendingUp, badge: "SEO" },
    { href: "/admin/audit-logs", label: "Audit Logs", icon: ClipboardList },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("makkal_ai_admin_auth");
    localStorage.removeItem("makkal_ai_admin_user");
    router.replace("/admin/login");
    router.refresh();
  };

  const isActive = (href: string) => {
    if (href === "/admin/dashboard" && (pathname === "/admin/dashboard" || pathname === "/admin")) return true;
    if (href !== "/admin/dashboard" && pathname.startsWith(href)) return true;
    return false;
  };

  return (
    <aside className="w-64 bg-[#07152D] text-slate-300 flex flex-col h-screen border-r border-slate-800 shrink-0">
      {/* Brand Header */}
      <div className="h-20 px-6 flex items-center justify-between border-b border-slate-800/80">
        <Link href="/admin/dashboard" className="flex items-center space-x-3 group">
          <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0">
            <Image
              src="/assets/icon-192x192.png"
              alt="MAKKAL AI Official Logo"
              width={44}
              height={44}
              className="w-full h-full object-contain rounded-full drop-shadow-[0_0_12px_rgba(0,140,255,0.35)]"
            />
          </div>
          <div>
            <div className="font-extrabold text-white text-base tracking-tight flex items-center space-x-1.5">
              <span>MAKKAL</span>
              <span className="text-[#008CFF]">AI</span>
            </div>
            <div className="text-[10px] text-slate-300 uppercase font-bold tracking-wider">
              Admin Portal
            </div>
            <div className="text-[9px] text-slate-300 font-medium tracking-tight">
              by <span className="text-amber-300 font-semibold">SAISNOVA Technologies</span>
            </div>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onCloseMobile}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                active
                  ? "bg-secondary text-white font-bold shadow-sm"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${active ? "text-white" : "text-slate-300"}`} aria-hidden="true" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    active ? "bg-white/20 text-white" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout & Back to Portal Footer */}
      <div className="p-4 border-t border-slate-800/80 space-y-2">
        <Link
          href="/"
          className="flex items-center justify-center space-x-2 w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <span>← Back to Public Website</span>
        </Link>

        <button
          onClick={handleLogout}
          className="flex items-center justify-center space-x-2 w-full py-2.5 px-3 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>

        {/* Subtle Watermark Branding */}
        <div className="pt-2.5 mt-1 text-center border-t border-slate-800/80">
          <span className="text-[10px] text-slate-500 font-medium tracking-wide">
            Powered by <strong className="text-amber-400 font-semibold">SAISNOVA Technologies</strong>
          </span>
        </div>
      </div>
    </aside>
  );
};
