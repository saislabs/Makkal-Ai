"use client";

import React from "react";
import Image from "next/image";

interface BrandLoaderProps {
  size?: "sm" | "md" | "lg";
  fullscreen?: boolean;
  label?: string;
  sublabel?: string;
}

export const BrandLoader: React.FC<BrandLoaderProps> = ({
  size = "md",
  fullscreen = false,
  label = "MAKKAL AI",
  sublabel = "Discover. Understand. Access.",
}) => {
  const dimensions = {
    sm: { wrapper: "w-12 h-12", logo: "w-9 h-9", px: 36, outerRing: "border-[2.5px]", innerInset: "inset-1" },
    md: { wrapper: "w-24 h-24", logo: "w-16 h-16", px: 64, outerRing: "border-[3px]", innerInset: "inset-1.5" },
    lg: { wrapper: "w-32 h-32", logo: "w-24 h-24", px: 96, outerRing: "border-[4px]", innerInset: "inset-2" },
  }[size];

  const renderSpinner = (darkSurface: boolean) => (
    <div className="flex flex-col items-center justify-center gap-4 select-none">
      <div className={`relative ${dimensions.wrapper} flex items-center justify-center`}>
        {/* Subtle ambient glow */}
        <span
          className="absolute inset-0 rounded-full bg-[#008CFF]/20 blur-md"
          aria-hidden="true"
        />
        {/* Outer rotating Electric Blue circular arc */}
        <span
          className={`absolute inset-0 rounded-full ${dimensions.outerRing} border-transparent border-t-[#008CFF] border-r-[#008CFF]/75 animate-spin shadow-[0_0_16px_rgba(0,140,255,0.45)]`}
          style={{ animationDuration: "0.85s" }}
          aria-hidden="true"
        />
        {/* Inner counter-rotating Premium Gold circular arc */}
        <span
          className={`absolute ${dimensions.innerInset} rounded-full border-[2.5px] border-transparent border-b-[#FFB800] border-l-[#FFB800]/80 animate-spin`}
          style={{ animationDirection: "reverse", animationDuration: "1.25s" }}
          aria-hidden="true"
        />
        {/* Stationary sharp circular MAKKAL AI logo */}
        <div
          className={`relative ${dimensions.logo} rounded-full flex items-center justify-center drop-shadow-[0_0_20px_rgba(0,140,255,0.35)]`}
        >
          <Image
            src="/assets/icon-192x192.png"
            alt="MAKKAL AI Loading"
            width={dimensions.px}
            height={dimensions.px}
            className="w-full h-full object-contain rounded-full"
            priority
          />
        </div>
      </div>

      {(label || sublabel) && size !== "sm" && (
        <div className="text-center space-y-1">
          {label && (
            <div
              className={`text-base font-extrabold tracking-tight ${
                darkSurface ? "text-white" : "text-[#07152D]"
              }`}
            >
              MAKKAL <span className="text-[#008CFF]">AI</span>
            </div>
          )}
          {sublabel && (
            <div
              className={`text-xs font-semibold tracking-wide ${
                darkSurface ? "text-[#FFB800]" : "text-slate-500"
              }`}
            >
              {sublabel}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (!fullscreen) {
    return renderSpinner(false);
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#050505]/65 backdrop-blur-md transition-opacity duration-300"
    >
      <div className="bg-gradient-to-b from-[#07152D] to-[#050505] px-10 py-8 rounded-3xl border border-[#FFB800]/40 shadow-[0_0_60px_rgba(0,140,255,0.35),0_20px_40px_rgba(0,0,0,0.5)]">
        {renderSpinner(true)}
      </div>
    </div>
  );
};
