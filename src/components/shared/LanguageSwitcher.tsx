"use client";

import React from "react";
import { useLanguage, Language } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  className?: string;
  size?: "sm" | "md";
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  className,
  size = "md",
}) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "inline-flex items-center bg-slate-100/90 p-1 rounded-full border border-slate-200/90 shadow-sm",
        size === "sm" ? "text-xs" : "text-xs sm:text-sm",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLanguage("ta")}
        aria-pressed={language === "ta"}
        lang="ta"
        className={cn(
          "px-3 py-1 rounded-full font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary",
          language === "ta"
            ? "bg-primary text-white shadow-sm"
            : "text-slate-700 hover:text-slate-900"
        )}
      >
        தமிழ்
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        aria-pressed={language === "en"}
        lang="en"
        className={cn(
          "px-3 py-1 rounded-full font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary",
          language === "en"
            ? "bg-primary text-white shadow-sm"
            : "text-slate-700 hover:text-slate-900"
        )}
      >
        English
      </button>
    </div>
  );
};
