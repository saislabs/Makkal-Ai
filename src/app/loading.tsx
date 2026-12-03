import React from "react";
import { BrandLoader } from "@/components/shared/BrandLoader";

export default function GlobalLoading() {
  return (
    <div className="min-h-[70vh] w-full flex items-center justify-center bg-[#FAFAFC] p-6">
      <BrandLoader
        size="lg"
        label="MAKKAL AI"
        sublabel="Loading public service portal..."
      />
    </div>
  );
}
