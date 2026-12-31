import React from "react";
import Link from "next/link";
import { GovernmentService } from "@/types/service";
import { Badge } from "@/components/ui/Badge";
import { Clock, ArrowRight, ShieldCheck, FileText, Briefcase, Fingerprint, CreditCard, GraduationCap, Sprout, HeartPulse, Heart, MapPin } from "lucide-react";

interface ServiceCardProps {
  service: GovernmentService;
  language?: "ta" | "en";
  className?: string;
  onQuickAction?: (service: GovernmentService, tab: "eligibility" | "documents" | "booking") => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  language = "ta",
  className,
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

  const cardBody = (
    <>
      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center p-2 group-hover:scale-105 transition-transform">
            {getIcon(service.icon_name)}
          </div>
          {isComingSoon ? (
            <Badge variant="warning" className="text-[10px] border border-amber-300/80">
              {language === "ta" ? "விரைவில் (Coming Soon)" : "Coming Soon"}
            </Badge>
          ) : service.service_type === "scheme" ? (
            <Badge variant="warning" className="text-[10px] border border-amber-300/80 bg-amber-50 text-amber-900">
              {language === "ta" ? "நலத்திட்டம்" : "Welfare Scheme"}
            </Badge>
          ) : (
            <Badge variant="verified" className="text-[10px]">
              {language === "ta" ? "சரிபார்க்கப்பட்டது" : "Verified"}
            </Badge>
          )}
        </div>

        <div className="text-[11px] font-bold text-secondary uppercase tracking-wider mb-1 line-clamp-1">
          {language === "ta" ? service.department_ta : service.department_en}
        </div>

        <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-secondary transition-colors leading-snug">
          {service.title_en}
        </h2>
        <p lang="ta" className="text-xs font-semibold text-slate-600 mb-2 font-tamil">
          {service.title_ta}
        </p>

        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
          {language === "ta" ? service.short_desc_ta : service.short_desc_en}
        </p>
      </div>

      {!isComingSoon && onQuickAction && (
        <div className="grid grid-cols-3 gap-1.5 pb-3 mb-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAction(service, "eligibility");
            }}
            className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-bold text-center transition-colors"
          >
            {language === "ta" ? "தகுதி" : "Eligibility"}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAction(service, "documents");
            }}
            className="px-2 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[10px] font-bold text-center transition-colors"
          >
            {language === "ta" ? "ஆவணங்கள்" : "Docs"}
          </button>
          <Link
            href={
              service.service_type === "scheme"
                ? `/book?service=${encodeURIComponent(service.slug)}&kind=scheme`
                : `/book?service=${encodeURIComponent(service.slug)}`
            }
            onClick={(e) => e.stopPropagation()}
            className="px-2 py-1.5 rounded-lg bg-[#FFB800] hover:bg-amber-400 text-[#0B2D55] text-[10px] font-extrabold text-center transition-colors inline-flex items-center justify-center"
          >
            {language === "ta" ? "Book" : "Book CSC"}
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
        className={`cursor-pointer group bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${className || ""}`}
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
      className={`group bg-white rounded-2xl p-6 border ${
        isComingSoon
          ? "border-amber-200/90 hover:border-amber-300"
          : "border-slate-200/90"
      } shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between ${className || ""}`}
    >
      {cardBody}
    </Link>
  );
};
