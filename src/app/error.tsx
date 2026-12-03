"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { Button, buttonVariants } from "@/components/ui/Button";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MAKKAL AI Route Error]:", error?.message);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Header />
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Something went wrong
            </h1>
            <p className="text-sm font-medium text-slate-700 font-tamil" lang="ta">
              இந்தப் பக்கத்தை ஏற்றும்போது எதிர்பாராத சிக்கல் ஏற்பட்டது.
            </p>
            <p className="text-sm text-slate-600">
              An unexpected display issue occurred while loading this page. Your personal data was not affected.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button onClick={reset} variant="default" className="gap-2 rounded-xl">
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again / மீண்டும் முயற்சி</span>
            </Button>
            <Link
              href="/"
              className={buttonVariants({ variant: "outline", className: "gap-2 rounded-xl" })}
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Return Home / முகப்பு</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
