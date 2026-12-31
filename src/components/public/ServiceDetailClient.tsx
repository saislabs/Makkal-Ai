"use client";

import React, { useState } from "react";
import Link from "next/link";
import { sanitizeUrl } from "@/lib/security/sanitize";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { ServiceActionModal, type ServiceModalTab } from "@/components/shared/ServiceActionModal";
import { VerificationBadge } from "@/components/shared/VerificationBadge";
import { SourceCitation } from "@/components/shared/SourceCitation";
import { buttonVariants } from "@/components/ui/Button";
import { normalizeApplicationSteps } from "@/lib/services/step-utils";
import type { GovernmentService } from "@/types/service";
import {
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  Building2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ListOrdered,
  FileCheck2,
} from "lucide-react";

export interface PendingServiceDetails {
  title_en?: string;
  title_ta?: string;
  department_en?: string;
  department_ta?: string;
}

interface ServiceDetailClientProps {
  slug: string;
  initialState?: "published" | "pending" | "not_found";
  initialService?: GovernmentService;
  initialRelated?: GovernmentService[];
  initialPendingError?: PendingServiceDetails | null;
}

export function ServiceDetailClient({
  slug,
  initialState,
  initialService,
  initialRelated,
  initialPendingError = null,
}: ServiceDetailClientProps) {
  const { language } = useLanguage();
  const hasSsrResolution = initialState !== undefined;

  const [currentService, setCurrentService] = useState<GovernmentService | undefined>(initialService);
  const [pendingError, setPendingError] = useState<PendingServiceDetails | null>(
    initialPendingError
  );
  const [relatedFromApi, setRelatedFromApi] = useState<GovernmentService[]>(initialRelated || []);
  const [isLoading, setIsLoading] = useState<boolean>(!hasSsrResolution);

  React.useEffect(() => {
    if (hasSsrResolution || !slug) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setPendingError(null);
    setCurrentService(undefined);
    setIsLoading(true);
    fetch(`/api/public/services/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (cancelled) return;
        const json = await res.json().catch(() => null);
        if (res.status === 403 && json?.error === "SERVICE_PENDING_VERIFICATION") {
          setCurrentService(undefined);
          setPendingError(json.details || { title_en: slug });
          return;
        }
        if (res.status === 404) {
          setCurrentService(undefined);
          setPendingError(null);
          return;
        }
        if (res.ok && json?.success && json.data?.service) {
          setPendingError(null);
          setCurrentService(json.data.service);
          if (Array.isArray(json.data.related)) {
            setRelatedFromApi(json.data.related);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hasSsrResolution, slug]);

  const service = currentService;
  const displaySteps = React.useMemo(
    () => normalizeApplicationSteps(service?.steps, service?.official_url),
    [service?.steps, service?.official_url]
  );
  const [activeTab, setActiveTab] = useState<"overview" | "eligibility" | "documents" | "steps">(
    "overview"
  );
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionModalTab, setActionModalTab] = useState<ServiceModalTab>("eligibility");

  if (isLoading && !service && !pendingError) {
    return (
      <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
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

  if (pendingError) {
    const blockedTitle =
      language === "ta"
        ? pendingError.title_ta || pendingError.title_en
        : pendingError.title_en || pendingError.title_ta;
    return (
      <div className="flex flex-col min-h-screen bg-[#FAFAFC]">
        <Header />
        <main id="main-content" className="flex-1 flex items-center justify-center p-6">
          <div
            role="alert"
            className="w-full max-w-lg bg-white rounded-3xl border border-rose-200 shadow-lg p-6 sm:p-8 text-center space-y-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="inline-flex items-center px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-extrabold uppercase tracking-wider">
              {language === "ta"
                ? "சரிபார்ப்பு நிலுவையில் · விரைவில் (Coming Soon)"
                : "403 · Verification Pending (Coming Soon)"}
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {language === "ta"
                ? "இந்த சேவை இன்னும் சரிபார்க்கப்படவில்லை"
                : "Service Awaiting Official Verification"}
            </h1>

            {blockedTitle && (
              <div className="text-sm font-bold text-slate-800 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-200">
                {blockedTitle}
              </div>
            )}

            <p className="text-sm text-slate-600 leading-relaxed">
              {language === "ta"
                ? "இந்த அரசு சேவை தற்போது நிர்வாக சரிபார்ப்பு நிலையில் உள்ளது. சரிபார்ப்பு மற்றும் ஒப்புதல் முடிந்த பின்பே முழு பக்கத்தையும் திறக்க முடியும்."
                : "This government service record is currently under official administrative review. Full procedure details cannot be opened until verification is approved."}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/services"
                className={
                  buttonVariants({ variant: "default" }) + " inline-flex items-center space-x-2"
                }
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>
                  {language === "ta" ? "அனைத்து சேவைகளுக்கும் திரும்புக" : "Back to Services"}
                </span>
              </Link>
              <Link href="/assistant" className={buttonVariants({ variant: "outline" })}>
                <span>{language === "ta" ? "AI உதவியாளரிடம் கேளுங்கள்" : "Ask MAKKAL AI"}</span>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="flex flex-col min-h-screen bg-[#FAFAFC]">
        <Header />
        <main id="main-content" className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-2xl font-bold text-slate-800">
            {language === "ta" ? "சேவை கண்டுபிடிக்கப்படவில்லை" : "Service Not Found"}
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            {language === "ta"
              ? "நீங்கள் தேடும் சேவை முகவரி தவறானது அல்லது நீக்கப்பட்டுள்ளது."
              : "The requested service guide does not exist or has been moved."}
          </p>
          <Link href="/services" className={buttonVariants({ variant: "default" }) + " mt-4"}>
            {language === "ta" ? "அனைத்து சேவைகளுக்கும் செல்க" : "Back to Services"}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const relatedServices = relatedFromApi.slice(0, 3);

  return (
    <div className="flex flex-col min-h-screen bg-[#FAFAFC]">
      <Header />

      <div className="bg-slate-100 border-b border-slate-200 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <Link href="/" className="hover:text-secondary font-medium">
              {language === "ta" ? "முகப்பு" : "Home"}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/services" className="hover:text-secondary font-medium">
              {language === "ta" ? "அரசு சேவைகள்" : "Services"}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-slate-900 font-semibold break-words">
              {service.title_en}
            </span>
          </nav>

          <VerificationBadge date={service.verification_date} language={language} />
        </div>
      </div>

      <main id="main-content" className="flex-1 py-8 sm:py-12 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6 min-w-0">
              <div className="bg-white rounded-2xl p-5 sm:p-8 border border-slate-200 shadow-sm min-w-0">
                <div className="flex items-center space-x-2 text-xs font-bold text-secondary uppercase tracking-wider mb-2">
                  <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="break-words">
                    {language === "ta" ? service.department_ta : service.department_en}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight break-words">
                  {service.title_en}
                </h1>
                <p lang="ta" className="text-base sm:text-lg font-semibold text-slate-600 mt-1 mb-4 font-tamil break-words">
                  {service.title_ta}
                </p>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed break-words">
                  {language === "ta" ? service.detailed_desc_ta : service.detailed_desc_en}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-6 mt-6 border-t border-slate-100 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 block mb-1">
                      {language === "ta" ? "அரசு கட்டணம்" : "Govt Fee"}
                    </span>
                    <span className="font-extrabold text-slate-900 text-sm">
                      {language === "ta" ? service.fee_ta : service.fee_en}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 block mb-1">
                      {language === "ta" ? "வழங்கும் காலம்" : "Processing Time"}
                    </span>
                    <span className="font-extrabold text-slate-900 text-sm">
                      {language === "ta" ? service.processing_time_ta : service.processing_time_en}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl col-span-2 sm:col-span-1">
                    <span className="text-slate-600 block mb-1">
                      {language === "ta" ? "விண்ணப்ப முறை" : "Application Mode"}
                    </span>
                    <span className="font-extrabold text-secondary text-sm">
                      {(() => {
                        const hasOnline = displaySteps.some((st) => st.is_online);
                        const hasOffline = displaySteps.some((st) => !st.is_online);
                        if (hasOnline && hasOffline) {
                          return language === "ta"
                            ? "ஆன்லைன் & இ-சேவை மையம்"
                            : "Online & e-Sevai / Field";
                        }
                        if (hasOnline) {
                          return language === "ta" ? "இணையதளம் (ஆன்லைன்)" : "Online Portal";
                        }
                        return language === "ta" ? "நேரடி அலுவலக சேவை" : "In-Person Counter";
                      })()}
                    </span>
                  </div>
                </div>

                {/* 3 Interactive Quick Actions: Eligibility, Required Docs, Nearby CSC Booking */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-5 mt-5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setActionModalTab("eligibility");
                      setActionModalOpen(true);
                    }}
                    className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition-colors"
                  >
                    <div className="text-xs font-extrabold text-emerald-900">
                      {language === "ta" ? "1. தகுதி சரிபார்ப்பு" : "1. Check Eligibility"}
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-0.5">
                      {language === "ta" ? "உடனடி தகுதி சோதனை" : "Interactive eligibility check"}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionModalTab("documents");
                      setActionModalOpen(true);
                    }}
                    className="p-3 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left transition-colors"
                  >
                    <div className="text-xs font-extrabold text-blue-900">
                      {language === "ta" ? "2. தேவையான ஆவணங்கள்" : "2. Required Documents"}
                    </div>
                    <div className="text-[11px] text-blue-700 mt-0.5">
                      {language === "ta" ? "ஆவணத் தயார் நிலை" : "Interactive document checklist"}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionModalTab("booking");
                      setActionModalOpen(true);
                    }}
                    className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-left transition-colors"
                  >
                    <div className="text-xs font-extrabold text-amber-950">
                      {language === "ta" ? "3. CSC ஸ்லாட் முன்பதிவு" : "3. Book Nearby CSC Slot"}
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5">
                      {language === "ta" ? "ஆன்லைன் / நேரடி இருக்கை" : "Movie-style seat & time booking"}
                    </div>
                  </button>
                </div>
              </div>

              <ServiceActionModal
                service={service}
                isOpen={actionModalOpen}
                initialTab={actionModalTab}
                language={language}
                onClose={() => setActionModalOpen(false)}
              />

              <div role="tablist" aria-label={language === "ta" ? "சேவை பிரிவுகள்" : "Service sections"} className="flex border-b border-slate-200 space-x-2 sm:space-x-4 text-xs sm:text-sm font-bold overflow-x-auto">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "overview" || activeTab === "steps"}
                  onClick={() => setActiveTab("overview")}
                  className={`pb-3 px-2 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "overview"
                      ? "border-secondary text-secondary"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {language === "ta" ? "முழு விவரங்கள்" : "Detailed Steps"}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "eligibility"}
                  onClick={() => setActiveTab("eligibility")}
                  className={`pb-3 px-2 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "eligibility"
                      ? "border-secondary text-secondary"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {language === "ta" ? "தகுதி வரம்புகள்" : "Eligibility Criteria"}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "documents"}
                  onClick={() => setActiveTab("documents")}
                  className={`pb-3 px-2 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === "documents"
                      ? "border-secondary text-secondary"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {language === "ta" ? "தேவையான ஆவணங்கள்" : "Required Documents"}
                </button>
              </div>

              {(activeTab === "overview" || activeTab === "steps") && (
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                      <ListOrdered className="w-5 h-5 text-secondary" />
                      <span>
                        {language === "ta"
                          ? "படி படியான விண்ணப்பிக்கும் நடைமுறைகள்"
                          : "Step-by-Step Application Procedures"}
                      </span>
                    </h2>
                    <span className="text-xs text-slate-500">
                      {displaySteps.length} {language === "ta" ? "படிகள்" : "Steps"}
                    </span>
                  </div>

                  <div className="space-y-6 relative before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-slate-200">
                    {displaySteps.map((st) => (
                      <div key={st.step} className="relative flex items-start space-x-4 group">
                        <div className="w-10 h-10 rounded-full bg-primary text-white font-bold flex items-center justify-center shrink-0 z-10 shadow-sm border-2 border-white">
                          {st.step}
                        </div>

                        <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 flex-1 min-w-0 border border-slate-200/80">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                              {language === "ta" ? st.title_ta : st.title_en}
                            </h3>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                              {st.is_online
                                ? language === "ta"
                                  ? "இணையதளம்"
                                  : "Online Step"
                                : language === "ta"
                                ? "அலுவலகம்"
                                : "Offline / Field"}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {language === "ta" ? st.desc_ta : st.desc_en}
                          </p>

                          {st.action_url && sanitizeUrl(st.action_url) && (
                            <a
                              href={sanitizeUrl(st.action_url)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1.5 text-xs font-bold text-secondary hover:text-secondary-dark mt-3"
                            >
                              <span>
                                {language === "ta"
                                  ? "நேரடி இணைப்பு திறக்க"
                                  : "Open Direct Portal Link"}
                              </span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "eligibility" && (
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2 pb-3 border-b border-slate-100">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>
                      {language === "ta"
                        ? "தகுதி வரம்புகள் மற்றும் விதிகள்"
                        : "Eligibility Criteria & Guidelines"}
                    </span>
                  </h2>

                  <ul className="space-y-3 pt-2">
                    {(language === "ta" ? service.eligibility_ta : service.eligibility_en).map(
                      (rule, idx) => (
                        <li
                          key={idx}
                          className="flex items-start space-x-3 p-3 rounded-xl bg-emerald-50/50 border border-emerald-100"
                        >
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                            {rule}
                          </span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {activeTab === "documents" && (
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2 pb-3 border-b border-slate-100">
                    <FileCheck2 className="w-5 h-5 text-purple-600" />
                    <span>
                      {language === "ta"
                        ? "தேவையான ஆவணங்களின் பட்டியல்"
                        : "Required Documents Checklist"}
                    </span>
                  </h2>

                  <div className="space-y-3 pt-2">
                    {service.required_documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 text-sm">
                              {language === "ta" ? doc.name_ta : doc.name_en}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                doc.mandatory
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {doc.mandatory
                                ? language === "ta"
                                  ? "கட்டாயம்"
                                  : "Mandatory"
                                : language === "ta"
                                ? "விருப்பத்தேர்வு"
                                : "Optional"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {language === "ta" ? doc.description_ta : doc.description_en}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <SourceCitation
                title={service.title_en}
                url={service.official_url}
                department={service.department_en}
                verifiedDate={service.verification_date}
                reference={service.source_reference}
                language={language}
              />
            </div>

            <div className="lg:col-span-4 space-y-6 min-w-0">
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-md space-y-5 sticky top-28 min-w-0">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    {language === "ta" ? "அதிகாரப்பூர்வ தளம்" : "Official Portal"}
                  </span>
                  <h2 className="font-bold text-slate-900 text-base mt-1">
                    {language === "ta" ? service.portal_name_ta : service.portal_name_en}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {language === "ta"
                      ? "தமிழ்நாடு அரசின் அதிகாரப்பூர்வ போர்ட்டலில் நேரடியாக விண்ணப்பிக்கலாம்."
                      : "Access the authentic Tamil Nadu Government portal to lodge your application."}
                  </p>
                </div>

                {sanitizeUrl(service.official_url) && (
                  <a
                    href={sanitizeUrl(service.official_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      buttonVariants({ variant: "secondary", size: "lg" }) +
                      " w-full rounded-xl font-bold flex items-center justify-center space-x-2 shadow-md"
                    }
                  >
                    <span>
                      {language === "ta"
                        ? "அரசு தளத்திற்குச் செல்லவும்"
                        : "Proceed to Official Portal"}
                    </span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}

                <div className="pt-4 border-t border-slate-100">
                  <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl p-4 border border-indigo-100 space-y-3">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span className="font-bold text-xs text-indigo-950">
                        {language === "ta"
                          ? "சந்தேகங்கள் உள்ளதா?"
                          : "Have questions on this service?"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">
                      {language === "ta"
                        ? "தேவையான ஆவணங்கள், தகுதி வரம்புகள் அல்லது நடைமுறைகள் பற்றி MAKKAL AI வழிகாட்டியிடம் எளிய தமிழில் கேளுங்கள்."
                        : "Ask our bilingual AI assistant in Tamil or English for instant verified explanations."}
                    </p>
                    <Link
                      href={`/assistant?q=${encodeURIComponent(
                        language === "ta"
                          ? `${service.title_ta} எப்படி பெறுவது?`
                          : `How to apply for ${service.title_en}?`
                      )}`}
                      className={buttonVariants({ variant: "accent", size: "sm" }) + " w-full font-bold"}
                    >
                      <span>{language === "ta" ? "AI வழிகாட்டியிடம் கேட்க" : "Ask MAKKAL AI"}</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {relatedServices.length > 0 && (
            <div className="pt-8 border-t border-slate-200 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {language === "ta" ? "தொடர்புடைய அரசு சேவைகள்" : "Related Government Services"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {language === "ta"
                      ? "நீங்கள் பார்க்க விரும்பும் பிற சேவைகள்"
                      : "Other certificates and permits in this category"}
                  </p>
                </div>
                <Link href="/services" className="text-xs font-bold text-secondary hover:underline">
                  {language === "ta" ? "அனைத்து சேவைகளையும் பார்க்க" : "View All"} →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {relatedServices.map((rel) => (
                  <ServiceCard key={rel.id} service={rel} language={language} />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
