import React from "react";
import Link from "next/link";
import { MakkalWordmark } from "@/components/shared/MakkalWordmark";

export const AdminFooter: React.FC = () => {
  return (
    <footer className="mt-10 pt-5 pb-6 border-t border-slate-200/90 text-xs text-slate-600 shrink-0">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
          <MakkalWordmark variant="dark" size="sm" />
          <span aria-hidden="true" className="text-slate-300">
            |
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#00529B] border border-blue-200/70 text-[11px] font-bold">
            Admin Governance Console
          </span>
        </div>

        <nav
          aria-label="Admin utility links"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-600"
        >
          <Link href="/" target="_blank" className="hover:text-[#0066CC] transition-colors">
            Public Citizen Site ↗
          </Link>
          <Link href="/admin/csc" className="hover:text-[#0066CC] transition-colors">
            CSC Approvals
          </Link>
          <Link href="/admin/analytics" className="hover:text-[#0066CC] transition-colors">
            Analytics
          </Link>
          <Link href="/admin/audit" className="hover:text-[#0066CC] transition-colors">
            Audit Logs
          </Link>
        </nav>

        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-600">
          <span>© 2027 MAKKAL AI</span>
          <span aria-hidden="true" className="text-slate-300">
            •
          </span>
          <span>
            Powered by{" "}
            <strong className="text-[#0B2D55] font-bold tracking-wide">
              SAISNOVA Technologies
            </strong>
          </span>
        </div>
      </div>
    </footer>
  );
};
