"use client";

import React, { useEffect, useState } from "react";
import { sanitizeUrl } from "@/lib/security/sanitize";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { PollReadinessChecker } from "@/components/shared/PollReadinessChecker";
import { CscSlotBookingWidget } from "@/components/shared/CscSlotBookingWidget";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import { buttonVariants } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { GovernmentScheme } from "@/types/service";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Gift,
  Sparkles,
  Users,
  ShieldCheck,
  FileText,
} from "lucide-react";

interface SchemeDetailClientProps {
  slug: string;
  initialScheme?: GovernmentScheme | null;
}

export function SchemeDetailClient({ slug, initialScheme }: SchemeDetailClientProps) {
  const { language } = useLanguage();
  const hasSsrResolution = initialScheme !== undefined;

  const [scheme, setScheme] = useState<GovernmentScheme | null>(initialScheme ?? null);
  const [isLoading, setIsLoading] = useState(!hasSsrResolution);
  const [showBookingSection, setShowBookingSection] = useState(false);

  useEffect(() => {
    if (hasSsrResolution || !slug) {
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    setScheme(null);
    fetch(`/api/public/schemes/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setScheme(null);
          return;
        }
        const json = await res.json().catch(() => null);
        if (json?.success && json.data) {
          setScheme(json.data);
        } else {
          setScheme(null);
        }
      })
      .catch(() => {
        if (active) setScheme(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasSsrResolution, slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <main id="main-content" className="flex-1 py-10">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 animate-pulse">
            <div className="h-8 w-2/3 bg-slate-200 rounded-xl" />
            <div className="h-4 w-1/2 bg-slate-200 rounded" />
            <div className="h-64 bg-white border border-slate-200 rounded-3xl" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!scheme) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
        <Header />
        <main id="main-content" className="flex-1 flex items-center justify-center p-8 text-center">
          <div className="max-w-md space-y-4">
            <h1 className="text-2xl font-bold text-slate-900">
              {language === "ta" ? "திட்டம் கிடைக்கவில்லை" : "Scheme Not Found"}
            </h1>
            <p className="text-sm text-slate-600">
              {language === "ta"
                ? "நீங்கள் தேடும் நலத்திட்டம் பட்டியலில் இல்லை அல்லது இன்னும் வெளியிடப்படவில்லை."
                : "The requested welfare scheme could not be found or is awaiting verification."}
            </p>
            <Link
              href="/schemes"
              className={buttonVariants({ variant: "default", className: "rounded-xl" })}
            >
              <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
              <span>{language === "ta" ? "திட்டங்கள் பட்டியலுக்கு" : "Back to Schemes"}</span>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const eligibilityList =
    language === "ta"
      ? scheme.eligibility_ta || scheme.eligibility_en || []
      : scheme.eligibility_en || [];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Header />

      <main id="main-content" className="flex-1 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 min-w-0">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-1.5">
            <Link href="/" className="hover:text-secondary">
              {language === "ta" ? "முகப்பு" : "Home"}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/schemes" className="hover:text-secondary">
              {language === "ta" ? "அரசு நலத்திட்டங்கள்" : "Schemes"}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-semibold break-words">
              {language === "ta" ? scheme.title_ta : scheme.title_en}
            </span>
          </nav>

          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-secondary uppercase tracking-wider">
                {language === "ta" ? scheme.department_ta : scheme.department_en}
              </span>
              <Badge variant="verified">
                {language === "ta" ? "சரிபார்க்கப்பட்டது" : "Verified"} •{" "}
                {scheme.last_verified_date || scheme.verification_date}
              </Badge>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                {scheme.title_en}
              </h1>
              <p lang="ta" className="text-base sm:text-lg font-bold text-secondary font-tamil">
                {scheme.title_ta}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start space-x-3">
              <Gift className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-bold uppercase text-amber-900">
                  {language === "ta" ? "திட்டத்தின் பயன்" : "Scheme Benefit"}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
                  {language === "ta" ? scheme.benefit_ta : scheme.benefit_en}
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {language === "ta" ? scheme.short_desc_ta : scheme.short_desc_en}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>{language === "ta" ? "தகுதி நிபந்தனைகள்" : "Eligibility Rules"}</span>
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {eligibilityList.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>{language === "ta" ? "தேவையான ஆவணங்கள்" : "Required Documents"}</span>
                </h2>
                {scheme.required_documents?.length ? (
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                    {scheme.required_documents.map((doc, idx) => (
                      <li key={doc.id || idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{language === "ta" ? doc.name_ta : doc.name_en}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-600">
                    {language === "ta"
                      ? "ஆதார் அட்டை மற்றும் ஸ்மார்ட் குடும்ப அட்டை விவரங்கள் அதிகாரப்பூர்வ தளத்தில் தேவைப்படும்."
                      : "Check Aadhaar and Smart Family Card requirements on the official portal."}
                  </p>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-slate-700 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {language === "ta"
                  ? "சுயாதீன தகவல் தளம்: MAKKAL AI அரசு இணையதளம் அல்ல. அதிகாரப்பூர்வ விண்ணப்பத்திற்கு கீழே உள்ள இணையதளத்தைப் பயன்படுத்தவும்."
                  : "Independent Guidance Notice: MAKKAL AI is not an official government portal. Submit applications only on the official portal linked below."}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              {sanitizeUrl(scheme.official_url) && (
                <a
                  href={sanitizeUrl(scheme.official_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    variant: "secondary",
                    className: "gap-2 rounded-xl",
                  })}
                >
                  <span>
                    {language === "ta"
                      ? "அதிகாரப்பூர்வ தளத்திற்குச் செல்லவும்"
                      : "Visit Official Portal"}
                  </span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}

              <Link
                href={`/assistant?q=${encodeURIComponent(scheme.title_en)}`}
                className={buttonVariants({
                  variant: "outline",
                  className: "gap-2 rounded-xl",
                })}
              >
                <Sparkles className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>{language === "ta" ? "AI உதவியாளரிடம் கேளுங்கள்" : "Ask AI Assistant"}</span>
              </Link>
            </div>
          </section>

          {/* Poll-Style Scheme Eligibility & Documents Checker -> Free CSC Slot Booking */}
          <section className="space-y-4">
            <PollReadinessChecker
              title={language === "ta" ? scheme.title_ta : scheme.title_en}
              eligibilityRules={eligibilityList}
              requiredDocuments={scheme.required_documents || []}
              officialUrl={scheme.official_url}
              bookCscHref={`/book?service=${encodeURIComponent(scheme.slug)}&kind=scheme`}
              language={language}
              onBookCscClick={() => setShowBookingSection(true)}
            />

            {showBookingSection && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-amber-300 shadow-lg space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {language === "ta"
                      ? "இலவச அருகிலுள்ள CSC மையம் ஸ்லாட் முன்பதிவு"
                      : "Book Free Nearby CSC Center Slot"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowBookingSection(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-900"
                  >
                    Hide ✕
                  </button>
                </div>
                <CscSlotBookingWidget initialService={schemeToGovernmentService(scheme)} compact />
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
