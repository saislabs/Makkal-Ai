import React from "react";
import Link from "next/link";
import { GovernmentScheme } from "@/types/service";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { Gift, Users, ExternalLink, Sparkles, CalendarCheck2 } from "lucide-react";
import { sanitizeUrl } from "@/lib/security/sanitize";

interface SchemeCardProps {
  scheme: GovernmentScheme;
  language?: "ta" | "en";
  className?: string;
}

export const SchemeCard: React.FC<SchemeCardProps> = ({
  scheme,
  language = "ta",
  className,
}) => {
  return (
    <div
      className={`bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between ${className || ""}`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
            {language === "ta" ? scheme.department_ta : scheme.department_en}
          </span>
          <Badge variant="verified" className="text-[10px] shrink-0">
            {language === "ta" ? "சரிபார்க்கப்பட்டது" : "Verified"}
          </Badge>
        </div>

        <Link href={`/schemes/${scheme.slug}`} className="group block">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-secondary leading-snug transition-colors">
            {scheme.title_en}
          </h2>
        </Link>
        <p lang="ta" className="text-sm font-semibold text-slate-600 mb-3 font-tamil">
          {scheme.title_ta}
        </p>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 mb-4 flex items-start space-x-2.5">
          <Gift className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-bold text-amber-900 uppercase">
              {language === "ta" ? "திட்டத்தின் பயன்" : "Scheme Benefit"}
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-900">
              {language === "ta" ? scheme.benefit_ta : scheme.benefit_en}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-700 mb-3">
          <Users className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          <span>
            <strong>{language === "ta" ? "பயனாளிகள்:" : "Target:"}</strong>{" "}
            {language === "ta" ? scheme.target_audience_ta : scheme.target_audience_en}
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed mb-4">
          {language === "ta" ? scheme.short_desc_ta : scheme.short_desc_en}
        </p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        {sanitizeUrl(scheme.official_url) ? (
          <a
            href={sanitizeUrl(scheme.official_url)!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-secondary hover:text-secondary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded"
          >
            <span>{language === "ta" ? "அதிகாரப்பூர்வ தளம்" : "Official Portal"}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-xs text-slate-500">
            {language === "ta" ? "அதிகாரப்பூர்வ தளம்" : "Official Portal"}
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/schemes/${scheme.slug}`}
            className={buttonVariants({ variant: "ghost", size: "sm", className: "text-xs font-semibold" })}
          >
            {language === "ta" ? "விவரம்" : "Details"}
          </Link>
          <Link
            href={`/assistant?q=${encodeURIComponent(scheme.title_ta)}`}
            className={buttonVariants({ variant: "outline", size: "sm", className: "text-xs gap-1" })}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-400" aria-hidden="true" />
            <span>{language === "ta" ? "AI வழிகாட்டி" : "Ask AI"}</span>
          </Link>
          <Link
            href={`/schemes/${scheme.slug}#scheme-workflow`}
            className="px-3.5 py-2 rounded-xl bg-[#FFB800] hover:bg-amber-400 active:scale-95 text-[#0B2D55] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-all"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === "ta" ? "தகுதி சரிபார்த்து Book செய்க" : "Check Eligibility & Book"}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
