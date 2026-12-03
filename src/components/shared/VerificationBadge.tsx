import React from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerificationBadgeProps {
  date?: string;
  source?: string;
  variant?: "pill" | "banner" | "subtle";
  language?: "ta" | "en";
  className?: string;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  date = "16 Apr 2025",
  source = "Government of Tamil Nadu",
  variant = "pill",
  language = "ta",
  className,
}) => {
  if (variant === "banner") {
    return (
      <div
        className={cn(
          "bg-emerald-50 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs text-emerald-900 font-medium",
          className
        )}
      >
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            {language === "ta"
              ? `சரிபார்க்கப்பட்ட தகவல் • கடைசியாக புதுப்பிக்கப்பட்டது: ${date}`
              : `Verified Civic Information • Last Verified: ${date}`}
          </span>
        </div>
        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">
          {source}
        </span>
      </div>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-sm",
        className
      )}
    >
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      <span>{language === "ta" ? "சரிபார்க்கப்பட்டது" : "Verified"}</span>
      {date && <span className="opacity-70 text-[10px]">({date})</span>}
    </span>
  );
};
