"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import type { GovernmentService } from "@/types/service";
import {
  FileText,
  Fingerprint,
  CreditCard,
  GraduationCap,
  Sprout,
  Briefcase,
  HeartPulse,
  Heart,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  MapPin,
} from "lucide-react";

const TARGET_SLUGS = [
  "income-certificate",
  "aadhaar-services",
  "pan-card-services",
  "education-scholarship",
  "employment-services",
  "agriculture-services",
  "healthcare-services",
  "women-child-welfare",
];

interface PopularServicesGridProps {
  initialServices?: GovernmentService[];
}

export const PopularServicesGrid: React.FC<PopularServicesGridProps> = ({ initialServices }) => {
  const { language, t } = useLanguage();
  const hasInitialData = Array.isArray(initialServices);
  const [liveServices, setLiveServices] = useState<GovernmentService[]>(
    hasInitialData ? initialServices : []
  );
  const [isLoading, setIsLoading] = useState(!hasInitialData);

  useEffect(() => {
    if (hasInitialData) {
      setIsLoading(false);
      return undefined;
    }
    let active = true;
    fetch("/api/public/services?pageSize=50")
      .then((res) => res.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setLiveServices(json.data.filter((s: GovernmentService) => s.status === "published"));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasInitialData]);

  const popularServices = useMemo(() => {
    const prioritized = TARGET_SLUGS.map((slug) =>
      liveServices.find((s) => s.slug === slug)
    ).filter((s): s is GovernmentService => Boolean(s));

    if (prioritized.length >= 8) return prioritized.slice(0, 8);
    const seen = new Set(prioritized.map((s) => s.slug));
    const extras = liveServices.filter((s) => !seen.has(s.slug));
    return [...prioritized, ...extras].slice(0, 8);
  }, [liveServices]);

  const getServiceVisual = (slug: string, iconName?: string) => {
    switch (slug) {
      case "income-certificate":
        return {
          icon: <FileText className="w-6 h-6 text-emerald-600" aria-hidden="true" />,
          bg: "bg-emerald-50 border-emerald-100",
        };
      case "community-certificate":
        return {
          icon: <ShieldCheck className="w-6 h-6 text-amber-600" aria-hidden="true" />,
          bg: "bg-amber-50 border-amber-100",
        };
      case "aadhaar-services":
        return {
          icon: <Fingerprint className="w-6 h-6 text-rose-600" aria-hidden="true" />,
          bg: "bg-rose-50 border-rose-100",
        };
      case "pan-card-services":
        return {
          icon: <CreditCard className="w-6 h-6 text-sky-600" aria-hidden="true" />,
          bg: "bg-sky-50 border-sky-100",
        };
      case "education-scholarship":
        return {
          icon: <GraduationCap className="w-6 h-6 text-indigo-600" aria-hidden="true" />,
          bg: "bg-indigo-50 border-indigo-100",
        };
      case "employment-services":
        return {
          icon: <Briefcase className="w-6 h-6 text-blue-600" aria-hidden="true" />,
          bg: "bg-blue-50 border-blue-100",
        };
      case "agriculture-services":
        return {
          icon: <Sprout className="w-6 h-6 text-emerald-600" aria-hidden="true" />,
          bg: "bg-emerald-50 border-emerald-100",
        };
      case "healthcare-services":
        return {
          icon: <HeartPulse className="w-6 h-6 text-rose-600" aria-hidden="true" />,
          bg: "bg-rose-50 border-rose-100",
        };
      case "women-child-welfare":
        return {
          icon: <Heart className="w-6 h-6 text-purple-600" aria-hidden="true" />,
          bg: "bg-purple-50 border-purple-100",
        };
      case "patta-chitta-transfer":
        return {
          icon: <MapPin className="w-6 h-6 text-cyan-700" aria-hidden="true" />,
          bg: "bg-cyan-50 border-cyan-100",
        };
      default:
        return {
          icon:
            iconName === "HeartPulse" ? (
              <HeartPulse className="w-6 h-6 text-primary" aria-hidden="true" />
            ) : (
              <FileText className="w-6 h-6 text-primary" aria-hidden="true" />
            ),
          bg: "bg-slate-50 border-slate-100",
        };
    }
  };

  return (
    <section className="py-10 sm:py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-6 pb-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {t("popularServicesTitle")}
            </h2>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center space-x-1 text-xs sm:text-sm font-bold text-secondary hover:text-secondary-dark group"
          >
            <span>{t("viewAll")}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Published Services Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading
            ? Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center space-x-3.5 animate-pulse"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
              ))
            : popularServices.map((service) => {
            const visual = getServiceVisual(service.slug, service.icon_name);
            return (
              <Link
                key={service.id}
                href={`/services/${service.slug}`}
                className="group bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm hover:shadow-md hover:border-blue-400 hover:-translate-y-0.5 transition-all flex items-center space-x-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${visual.bg} group-hover:scale-105 transition-transform`}
                >
                  {visual.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-secondary transition-colors truncate">
                    {language === "ta" ? service.title_ta : service.title_en}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium truncate mt-0.5">
                    {language === "ta" ? service.title_en : service.title_ta}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Verified Information bottom pill banner matching Reference */}
        <div className="mt-8 bg-[#F8FAFC] border border-slate-200/90 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center space-x-2.5 text-xs sm:text-sm">
            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span className="font-bold text-slate-800">
              {language === "ta" ? "சரிபார்க்கப்பட்ட தகவல்" : "Verified Information"}
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span className="text-slate-600 text-xs">
              {language === "ta"
                ? "அதிகாரப்பூர்வ போர்ட்டல் தகவல்களின் அடிப்படையில்"
                : "Cross-referenced against official portals"}
            </span>
          </div>

          <a
            href="https://www.tn.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-700 hover:text-primary transition-colors"
          >
            <span>
              {language === "ta"
                ? "ஆதாரம்: தமிழ்நாடு அரசு போர்ட்டல்கள்"
                : "Source: Government of Tamil Nadu"}
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
