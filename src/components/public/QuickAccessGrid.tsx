"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { CATEGORIES } from "@/lib/data/categories";
import type { ServiceCategory } from "@/types/service";
import {
  Search,
  Star,
  CheckCircle2,
  FileText,
  ListOrdered,
  Headphones,
} from "lucide-react";

export const QuickAccessGrid: React.FC = () => {
  const { language } = useLanguage();
  const [liveCategories, setLiveCategories] = useState<ServiceCategory[]>(CATEGORIES);

  useEffect(() => {
    let active = true;
    fetch("/api/public/categories", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setLiveCategories(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case "Search":
        return <Search className="w-6 h-6 text-blue-600" aria-hidden="true" />;
      case "Star":
        return <Star className="w-6 h-6 text-amber-500 fill-amber-500" aria-hidden="true" />;
      case "CheckCircle2":
        return <CheckCircle2 className="w-6 h-6 text-emerald-600" aria-hidden="true" />;
      case "FileText":
        return <FileText className="w-6 h-6 text-purple-600" aria-hidden="true" />;
      case "ListOrdered":
        return <ListOrdered className="w-6 h-6 text-cyan-600" aria-hidden="true" />;
      case "Headphones":
        return <Headphones className="w-6 h-6 text-indigo-600" aria-hidden="true" />;
      default:
        return <Search className="w-6 h-6 text-blue-600" aria-hidden="true" />;
    }
  };

  const getCardLink = (id: string) => {
    switch (id) {
      case "services":
        return "/services";
      case "schemes":
        return "/schemes";
      case "eligibility":
        return "/services?filter=eligibility";
      case "checklist":
        return "/services?filter=documents";
      case "step-by-step":
        return "/services?filter=steps";
      case "assistant":
        return "/assistant";
      default:
        return "/services";
    }
  };

  return (
    <section className="py-8 sm:py-10 bg-[#F8FAFC] border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="sr-only">
          {language === "ta" ? "விரைவு அணுகல் சேவைகள்" : "Quick Access Public Services"}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {liveCategories.map((cat) => (
            <Link
              key={cat.id}
              href={getCardLink(cat.id)}
              className="group flex flex-col items-center text-center p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-1 bg-white border-slate-200/90 hover:border-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-3 transition-transform group-hover:scale-110 ${
                  cat.id === "services"
                    ? "bg-blue-50 text-blue-600"
                    : cat.id === "schemes"
                    ? "bg-amber-50 text-amber-500"
                    : cat.id === "eligibility"
                    ? "bg-emerald-50 text-emerald-600"
                    : cat.id === "checklist"
                    ? "bg-purple-50 text-purple-600"
                    : cat.id === "step-by-step"
                    ? "bg-cyan-50 text-cyan-600"
                    : "bg-indigo-50 text-indigo-600"
                }`}
              >
                {getIcon(cat.icon_name)}
              </div>
              <h3 className="font-bold text-slate-800 text-xs sm:text-sm leading-snug line-clamp-2 mb-1 group-hover:text-secondary">
                {language === "ta" ? cat.name_ta : cat.name_en}
              </h3>
              <p className="text-[11px] text-slate-600 line-clamp-2 hidden sm:block">
                {language === "ta" ? cat.description_ta : cat.description_en}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
