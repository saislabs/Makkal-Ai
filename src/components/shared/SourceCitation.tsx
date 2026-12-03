import React from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceCitationProps {
  title: string;
  url: string;
  department?: string;
  verifiedDate?: string;
  reference?: string;
  language?: "ta" | "en";
  className?: string;
}

export const SourceCitation: React.FC<SourceCitationProps> = ({
  title,
  url,
  department,
  verifiedDate = "16 Apr 2025",
  reference,
  language = "ta",
  className,
}) => {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 text-xs text-slate-600 space-y-2",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1.5 font-bold text-slate-800">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>{language === "ta" ? "அதிகாரப்பூர்வ அரசு மூலம்" : "Official Government Source"}</span>
        </div>
        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold border border-emerald-200">
          {language === "ta" ? `சரிபார்க்கப்பட்டது: ${verifiedDate}` : `Verified: ${verifiedDate}`}
        </span>
      </div>

      <div className="text-slate-700 font-medium">{title}</div>
      {department && <div className="text-[11px] text-slate-500">{department}</div>}
      {reference && <div className="text-[10px] text-slate-400 italic font-mono">{reference}</div>}

      <div className="pt-1">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1.5 text-secondary hover:text-secondary-dark font-bold text-xs group"
        >
          <span>{language === "ta" ? "அதிகாரப்பூர்வ போர்ட்டல் இணைப்பு" : "Open Authentic Portal"}</span>
          <ExternalLink className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>
    </div>
  );
};
