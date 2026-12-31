import React from "react";

export default function GlobalLoading() {
  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] bg-gradient-to-r from-[#0066CC] via-[#FFB800] to-[#0066CC] animate-pulse pointer-events-none"
    />
  );
}
