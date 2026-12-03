import React from "react";
import Image from "next/image";

export const AdminFooter: React.FC = () => {
  return (
    <footer className="mt-8 pt-6 pb-4 border-t border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
      <div className="flex items-center space-x-2">
        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0">
          <Image
            src="/assets/icon-192x192.png"
            alt="MAKKAL AI Logo"
            width={28}
            height={28}
            className="w-full h-full object-contain rounded-full drop-shadow-[0_1px_4px_rgba(7,21,45,0.2)]"
          />
        </div>
        <span className="font-semibold text-[#07152D]">MAKKAL AI</span>
        <span aria-hidden="true">•</span>
        <span>Tamil Nadu Public Service AI Assistant</span>
      </div>

      <div className="flex items-center space-x-1.5 text-[11px] text-slate-600">
        <span>Powered by</span>
        <strong className="text-slate-800 font-bold tracking-wide">
          SAISNOVA Technologies
        </strong>
      </div>

      <div className="text-[11px] text-slate-600">
        © 2026 MAKKAL AI. All Rights Reserved.
      </div>
    </footer>
  );
};
