"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MakkalWordmark } from "@/components/shared/MakkalWordmark";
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
    const loadCounts = (forceRefresh = false) => {
      if (!forceRefresh) {
        try {
          const cachedRaw = sessionStorage.getItem("makkal_admin_counts_cache");
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            if (parsed?.counts && Date.now() - Number(parsed.at || 0) < 25_000) {
              setCounts(parsed.counts);
              return;
            }
          }
        } catch {}
      }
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
            try {
              sessionStorage.setItem(
                "makkal_admin_counts_cache",
                JSON.stringify({ counts: json.data.counts, at: Date.now() })
              );
            } catch {}
          }
        })
        .catch(() => {});
    };
    loadCounts();
    const handleAdminCatalogUpdated = () => {
      loadCounts(true);
      if (typeof BroadcastChannel !== "undefined") {
        try {
          const bc = new BroadcastChannel("makkal-admin-sync");
          bc.postMessage({ type: "sync", at: Date.now() });
          bc.close();
        } catch {
          // Ignore BroadcastChannel errors in restricted contexts
        }
      }
    };
    window.addEventListener("makkal:catalog-updated", handleAdminCatalogUpdated);
    return () => {
      active = false;
      window.removeEventListener("makkal:catalog-updated", handleAdminCatalogUpdated);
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
    <aside className="w-64 bg-white text-slate-700 flex flex-col h-screen border-r border-slate-200 shrink-0 shadow-[2px_0_12px_rgba(11,45,85,0.03)]">
      {/* Brand Header */}
      <div className="h-20 px-5 flex items-center justify-between border-b border-slate-200/90">
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center group transition-transform hover:scale-[1.02]"
        >
          <MakkalWordmark variant="dark" size="md" />
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-[#0B2D55] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00529B]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onCloseMobile}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00529B] ${
                active
                  ? "bg-[#EAF3FF] text-[#00529B] font-extrabold border border-blue-200/80 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0B2D55]"
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${active ? "text-[#00529B]" : "text-slate-500"}`} aria-hidden="true" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    active ? "bg-[#00529B] text-white" : "bg-slate-100 text-slate-600"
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
      <div className="p-4 border-t border-slate-200 space-y-2 bg-slate-50/70">
        <Link
          href="/"
          className="flex items-center justify-center space-x-2 w-full py-2 px-3 rounded-xl text-xs font-bold text-[#0B2D55] bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
        >
          <span>← Back to Public Website</span>
        </Link>

        <button
          onClick={handleLogout}
          className="flex items-center justify-center space-x-2 w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>

        {/* Subtle Attribution */}
        <div className="pt-2 text-center border-t border-slate-200/80">
          <span className="text-[10px] text-slate-500 font-medium tracking-wide">
            Powered by <strong className="text-[#0B2D55] font-bold">SAISNOVA Technologies</strong>
          </span>
        </div>
      </div>
    </aside>
  );
};
