import React from "react";
import { cn } from "@/lib/utils";

interface MakkalWordmarkProps {
  /** "dark" renders deep indigo-navy text for white/light backgrounds; "light" renders white text for dark footers/headers. */
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_STYLES = {
  sm: {
    emblem: "w-4 h-4",
    spark: "w-3 h-3",
    text: "text-lg leading-none",
    gap: "gap-1.5",
  },
  md: {
    emblem: "w-6 h-6 sm:w-7 sm:h-7",
    spark: "w-3.5 h-3.5 sm:w-4 sm:h-4",
    text: "text-2xl sm:text-[28px] leading-none",
    gap: "gap-2",
  },
  lg: {
    emblem: "w-7 h-7 sm:w-8 sm:h-8",
    spark: "w-4 h-4 sm:w-[18px] sm:h-[18px]",
    text: "text-3xl sm:text-[34px] leading-none",
    gap: "gap-2.5",
  },
};

export const MakkalWordmark: React.FC<MakkalWordmarkProps> = ({
  variant = "dark",
  size = "md",
  className,
}) => {
  const s = SIZE_STYLES[size];
  const primaryTextColor = variant === "light" ? "text-white" : "text-[#07152D]";
  const aiTextColor = variant === "light" ? "text-[#38BDF8]" : "text-[#0066CC]";
  const primaryRibbon = variant === "light" ? "#38BDF8" : "#0066CC";
  const accentRibbon = "#FFB800";

  return (
    <span
      className={cn(
        "inline-flex items-center select-none whitespace-nowrap",
        s.gap,
        className
      )}
      aria-label="makkal ai"
    >
      {/* Dual-tone slanted civic chevron mark replacing left dot */}
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0", s.emblem)}
        aria-hidden="true"
      >
        <path
          d="M5.5 21.5L11.5 6.5H16.2L10.2 21.5H5.5Z"
          fill={primaryRibbon}
        />
        <path
          d="M14.2 21.5L18.4 11H22.8L18.6 21.5H14.2Z"
          fill={accentRibbon}
        />
      </svg>

      {/* Dual-tone wordmark */}
      <span
        className={cn(
          "font-black tracking-[-0.045em] lowercase inline-flex items-baseline",
          s.text
        )}
        style={{ fontFamily: "var(--font-inter), 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
      >
        <span className={primaryTextColor}>makkal</span>
        <span className={cn("ml-[0.14em]", aiTextColor)}>ai</span>
      </span>

      {/* 4-point AI star spark replacing right dot */}
      <svg
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0 -translate-y-1.5", s.spark)}
        aria-hidden="true"
      >
        <path
          d="M10 1L12.1 7.9L19 10L12.1 12.1L10 19L7.9 12.1L1 10L7.9 7.9L10 1Z"
          fill={accentRibbon}
        />
      </svg>
    </span>
  );
};
