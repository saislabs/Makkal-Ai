import React from "react";
import Link from "next/link";
import { GovernmentService } from "@/types/service";
import { Badge } from "@/components/ui/Badge";
import { Clock, Info, ShieldCheck, FileText, Briefcase, Fingerprint, CreditCard, GraduationCap, Sprout, HeartPulse, Heart, MapPin } from "lucide-react";

interface ServiceCardProps {
  service: GovernmentService;
  language?: "ta" | "en";
  className?: string;
  viewMode?: "grid" | "list";
  onQuickAction?: (service: GovernmentService, tab: "eligibility" | "documents" | "booking") => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  language = "ta",
  className,
  viewMode = "grid",
  onQuickAction,
}) => {
  const isComingSoon =
    service.status === "pending_verification" || service.status === "verified";

  const getIcon = (name: string) => {
    const iconClass = "w-6 h-6";
    switch (name) {
      case "FileText":
        return <FileText className={`${iconClass} text-emerald-600`} />;
      case "ShieldCheck":
        return <ShieldCheck className={`${iconClass} text-blue-600`} />;
      case "Fingerprint":
        return <Fingerprint className={`${iconClass} text-rose-600`} />;
      case "CreditCard":
        return <CreditCard className={`${iconClass} text-sky-600`} />;
      case "GraduationCap":
        return <GraduationCap className={`${iconClass} text-indigo-600`} />;
      case "Sprout":
        return <Sprout className={`${iconClass} text-emerald-600`} />;
      case "Briefcase":
        return <Briefcase className={`${iconClass} text-blue-600`} />;
      case "HeartPulse":
        return <HeartPulse className={`${iconClass} text-rose-600`} />;
      case "Heart":
        return <Heart className={`${iconClass} text-purple-600`} />;
      case "MapPin":
        return <MapPin className={`${iconClass} text-amber-600`} />;
      default:
        return <FileText className={`${iconClass} text-primary`} />;
    }
  };

  if (viewMode === "list") {
    return (
      <div
        className={`group bg-white rounded-xl p-4 border border-slate-200 hover:border-[#00529B] shadow-2xs card-hover-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${className || ""}`}
      >
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-center p-2 shrink-0">
            {getIcon(service.icon_name)}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {isComingSoon ? (
                <Badge variant="warning" className="text-[10px]">
                  {language === "ta" ? "விரைவில்" : "Coming Soon"}
                </Badge>
              ) : service.service_type === "scheme" ? (
                <span className="px-2 py-0.5 rounded bg-[#D97706] text-white text-[10px] font-extrabold uppercase">
                  {language === "ta" ? "நலத்திட்டம்" : "SCHEME"}
                </span>
              ) : service.is_popular ? (
                <span className="px-2 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-extrabold uppercase">
                  {language === "ta" ? "பிரபலமானது" : "POPULAR"}
                </span>
              ) : (
                <Badge variant="verified" className="text-[10px]">
                  {language === "ta" ? "சரிபார்க்கப்பட்டது" : "Verified"}
                </Badge>
              )}
              <span className="text-[11px] font-bold text-[#00529B] truncate">
                {language === "ta" ? service.department_ta : service.department_en}
              </span>
            </div>
            <h2 className="text-base font-extrabold text-[#0B2D55] leading-snug">
              {language === "ta" ? service.title_ta : service.title_en}
            </h2>
            <p className="text-xs text-slate-600 line-clamp-1">
              {language === "ta" ? service.short_desc_ta : service.short_desc_en}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{language === "ta" ? service.processing_time_ta : service.processing_time_en}</span>
              </span>
              <span>•</span>
              <span className="font-bold text-emerald-700">
                {service.fee_amount === 0 ? (language === "ta" ? "இலவசம்" : "Free") : `₹${service.fee_amount}`}
              </span>
            </div>
          </div>
        </div>

        {!isComingSoon && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onQuickAction && (
              <>
                <button
                  type="button"
                  onClick={() => onQuickAction(service, "eligibility")}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold transition-colors"
                >
                  {language === "ta" ? "தகுதி" : "Eligibility"}
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAction(service, "documents")}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#EAF3FF] hover:bg-blue-100 border border-blue-200 text-[#0B2D55] text-xs font-bold transition-colors"
                >
                  {language === "ta" ? "ஆவணங்கள்" : "Docs"}
                </button>
              </>
            )}
            <Link
              href={
                service.service_type === "scheme"
                  ? `/schemes/${service.slug}#scheme-workflow`
                  : `/book?service=${encodeURIComponent(service.slug)}`
              }
              className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#00529B] hover:bg-[#0B2D55] text-white text-xs font-bold inline-flex items-center justify-center transition-colors"
            >
              {language === "ta" ? "தொடங்கவும்" : "Open"}
            </Link>
          </div>
        )}
      </div>
    );
  }

  const cardBody = (
    <>
      <div>
        <div className="flex items-start justify-between mb-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-center p-2 group-hover:scale-105 transition-transform">
            {getIcon(service.icon_name)}
          </div>
          <div className="flex items-center gap-1.5">
            {isComingSoon ? (
              <Badge variant="warning" className="text-[10px] border border-amber-300/80">
                {language === "ta" ? "விரைவில் (Coming Soon)" : "Coming Soon"}
              </Badge>
            ) : service.service_type === "scheme" ? (
              <span className="px-2 py-0.5 rounded bg-[#D97706] text-white text-[10px] font-extrabold uppercase">
                {language === "ta" ? "நலத்திட்டம்" : "SCHEME"}
              </span>
            ) : service.is_popular ? (
              <span className="px-2 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-extrabold uppercase">
                {language === "ta" ? "பிரபலமானது" : "POPULAR"}
              </span>
            ) : (
              <Badge variant="verified" className="text-[10px]">
                {language === "ta" ? "சரிபார்க்கப்பட்டது" : "Verified"}
              </Badge>
            )}
            {!isComingSoon && onQuickAction && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAction(service, "eligibility");
                }}
                aria-label={language === "ta" ? "விரைவு தகவல்" : "Service Info"}
                className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#EAF3FF] text-slate-600 hover:text-[#00529B] inline-flex items-center justify-center transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="text-[11px] font-bold text-[#00529B] uppercase tracking-wider mb-1 line-clamp-1">
          {language === "ta" ? service.department_ta : service.department_en}
        </div>

        <h2 className="text-[15px] sm:text-base font-extrabold text-[#0B2D55] group-hover:text-[#00529B] transition-colors leading-snug">
          {service.title_en}
        </h2>
        <p lang="ta" className="text-xs font-semibold text-slate-600 mb-2 font-tamil">
          {service.title_ta}
        </p>

        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-3.5">
          {language === "ta" ? service.short_desc_ta : service.short_desc_en}
        </p>
      </div>

      {!isComingSoon && (
        <div className="pb-3 mb-1">
          <Link
            href={
              service.service_type === "scheme"
                ? `/schemes/${service.slug}#scheme-workflow`
                : `/services/${service.slug}#service-workflow`
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full min-h-[42px] px-3 py-2.5 rounded-xl bg-[#00529B] hover:bg-[#0B2D55] active:scale-[0.98] text-white text-xs font-extrabold inline-flex items-center justify-center text-center leading-snug gap-1.5 shadow-2xs transition-all duration-150"
          >
            <span>
              {language === "ta"
                ? "தகுதி சரிபார்த்து Book செய்க →"
                : "Check Eligibility & Book CSC →"}
            </span>
          </Link>
        </div>
      )}

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-medium">
        {isComingSoon ? (
          <>
            <span className="flex items-center space-x-1 text-amber-800">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>{language === "ta" ? "சரிபார்ப்பில் உள்ளது" : "Pending Verification"}</span>
            </span>
            <span className="font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md text-xs">
              {language === "ta" ? "விரைவில்" : "Coming Soon"}
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center space-x-1 text-slate-600">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{language === "ta" ? service.processing_time_ta : service.processing_time_en}</span>
            </span>
            <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md text-xs">
              {service.fee_amount === 0 ? (language === "ta" ? "இலவசம்" : "Free") : `₹${service.fee_amount}`}
            </span>
          </>
        )}
      </div>
    </>
  );

  if (!isComingSoon && onQuickAction) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onQuickAction(service, "eligibility")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onQuickAction(service, "eligibility");
          }
        }}
        className={`cursor-pointer group bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/90 shadow-sm hover:shadow-lg lg:hover:-translate-y-1 active:scale-[0.985] transition-all duration-150 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${className || ""}`}
      >
        {cardBody}
      </div>
    );
  }

  return (
    <Link
      href={
        service.service_type === "scheme"
          ? `/schemes/${service.slug}`
          : `/services/${service.slug}`
      }
      className={`group bg-white rounded-2xl p-4 sm:p-6 border ${
        isComingSoon
          ? "border-amber-200/90 hover:border-amber-300"
          : "border-slate-200/90"
      } shadow-sm hover:shadow-lg lg:hover:-translate-y-1 active:scale-[0.985] transition-all duration-150 flex flex-col justify-between ${className || ""}`}
    >
      {cardBody}
    </Link>
  );
};
