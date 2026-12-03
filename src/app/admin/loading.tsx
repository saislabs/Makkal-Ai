import React from "react";
import { BrandLoader } from "@/components/shared/BrandLoader";

export default function AdminLoading() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] p-6">
      <BrandLoader
        size="lg"
        label="MAKKAL AI Admin"
        sublabel="Loading management console..."
      />
    </div>
  );
}
