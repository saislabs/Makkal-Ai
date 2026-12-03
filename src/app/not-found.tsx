"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { buttonVariants } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { Compass, Home, Search } from "lucide-react";

export default function NotFound() {
  const { language } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Header />
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-secondary flex items-center justify-center">
            <Compass className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-widest text-secondary">
              404 • Page Not Found
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {language === "ta"
                ? "நீங்கள் தேடும் பக்கம் கிடைக்கவில்லை"
                : "Requested Page Not Found"}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {language === "ta"
                ? "தவறான முகவரி அல்லது நீக்கப்பட்ட பக்கமாக இருக்கலாம். முகப்புப் பக்கம் அல்லது அரசு சேவைகள் பட்டியலுக்குச் செல்லவும்."
                : "The page you requested may have moved or does not exist. Return home or browse verified Tamil Nadu public services."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className={buttonVariants({
                variant: "default",
                className: "gap-2 rounded-xl",
              })}
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>{language === "ta" ? "முகப்புப் பக்கம்" : "Back to Home"}</span>
            </Link>
            <Link
              href="/services"
              className={buttonVariants({
                variant: "outline",
                className: "gap-2 rounded-xl",
              })}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{language === "ta" ? "அரசு சேவைகள்" : "Browse Services"}</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
