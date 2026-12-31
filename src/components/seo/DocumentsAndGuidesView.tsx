"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { SeoBreadcrumb } from "./SeoBreadcrumb";
import { DocumentGuideRecord, GuideArticleRecord, SupportedLocale } from "@/types/seo";
import { useLanguage } from "@/context/LanguageContext";
import { sanitizeUrl } from "@/lib/security/sanitize";
import { ArrowRight, BookOpen, ExternalLink, FileCheck2 } from "lucide-react";

export function DocumentsDirectoryView({
  docs,
  forcedLocale,
  prefixPath = "",
}: {
  docs: DocumentGuideRecord[];
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "தேவையான ஆவணங்கள்" : "Required Documents" },
        ]}
      />
      <section className="bg-gradient-to-r from-[#07152D] to-[#102A56] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {lang === "ta"
              ? "அரசு சேவைகளுக்கான தேவையான ஆவணங்கள் பட்டியல்"
              : "Required Documents Checklists for Tamil Nadu Services"}
          </h1>
          <p className="text-sm text-blue-100">
            {lang === "ta"
              ? "வருமானம், சாதி, பட்டா சிட்டா உள்ளிட்ட சான்றிதழ்களுக்குத் தேவையான ஆவணங்கள் மற்றும் கோப்பு அளவு விவரங்கள்."
              : "Exact mandatory and optional document checklists with scan size limits before visiting e-Sevai or CSC."}
          </p>
        </div>
      </section>
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {docs.map((d) => (
            <article key={d.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <FileCheck2 className="w-6 h-6 text-[#0066CC]" />
                <h2 className="text-base font-extrabold text-slate-900">
                  <Link href={`${prefixPath}/documents/${d.slug}`} className="hover:text-[#0066CC]">
                    {lang === "ta" ? d.title_ta : d.title_en}
                  </Link>
                </h2>
                <p className="text-xs text-slate-600 line-clamp-3">
                  {lang === "ta" ? d.direct_answer_ta : d.direct_answer_en}
                </p>
              </div>
              <Link
                href={`${prefixPath}/documents/${d.slug}`}
                className="text-xs font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
              >
                <span>{lang === "ta" ? "முழு ஆவணப் பட்டியல்" : "View Document Checklist"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function DocumentDetailView({
  doc,
  forcedLocale,
  prefixPath = "",
}: {
  doc: DocumentGuideRecord;
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;
  const sourceUrl = sanitizeUrl(doc.official_source_url);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "ஆவணங்கள்" : "Documents", href: `${prefixPath}/documents` },
          { name: lang === "ta" ? doc.title_ta : doc.title_en },
        ]}
      />
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <article className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {lang === "ta" ? doc.title_ta : doc.title_en}
            </h1>
            <p className="text-sm text-slate-800 bg-blue-50/70 p-4 rounded-2xl border border-blue-100 leading-relaxed">
              {lang === "ta" ? doc.direct_answer_ta : doc.direct_answer_en}
            </p>

            <section className="space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ta" ? "கட்டாய ஆவணங்கள் என்ன?" : "What Mandatory Documents are Required?"}
              </h2>
              <div className="space-y-2">
                {doc.mandatory_docs.map((item, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">
                      {lang === "ta" ? item.name_ta : item.name_en}
                    </span>
                    <span className="text-slate-600">{item.spec}</span>
                  </div>
                ))}
              </div>
            </section>

            {doc.optional_docs.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ta" ? "கூடுதல் / பொருந்தினால் தேவையான ஆவணங்கள்" : "Supporting / Conditional Documents"}
                </h2>
                <div className="space-y-2">
                  {doc.optional_docs.map((item, i) => (
                    <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        {lang === "ta" ? item.name_ta : item.name_en}
                      </span>
                      <span className="text-slate-600">{item.spec}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {doc.faqs && doc.faqs.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">FAQs</h2>
                {doc.faqs.map((faq, i) => (
                  <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-sm text-slate-900">
                      {lang === "ta" ? faq.question_ta : faq.question_en}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {lang === "ta" ? faq.answer_ta : faq.answer_en}
                    </p>
                  </div>
                ))}
              </section>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">
                {lang === "ta" ? "சரிபார்க்கப்பட்ட தேதி:" : "Last Verified:"} {doc.last_verified_date}
              </span>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/book"
                  className="px-4 py-2 rounded-xl bg-[#FFB800] text-[#050505] font-extrabold"
                >
                  {lang === "ta" ? "CSC ஸ்லாட் முன்பதிவு →" : "Book CSC Slot →"}
                </Link>
                {doc.related_service_slug && (
                  <Link
                    href={`${prefixPath}/services/${doc.related_service_slug}`}
                    className="px-4 py-2 rounded-xl bg-[#07152D] text-white font-bold"
                  >
                    {lang === "ta" ? "முழு சேவை வழிகாட்டி →" : "View Full Service Guide →"}
                  </Link>
                )}
                {sourceUrl && (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl border border-slate-300 font-bold inline-flex items-center gap-1"
                  >
                    <span>{lang === "ta" ? "அதிகாரப்பூர்வ ஆதாரம்" : "Official Source"}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function GuidesDirectoryView({
  guides,
  forcedLocale,
  prefixPath = "",
}: {
  guides: GuideArticleRecord[];
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "வழிகாட்டிகள்" : "Application Guides" },
        ]}
      />
      <section className="bg-gradient-to-r from-[#07152D] to-[#102A56] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {lang === "ta"
              ? "படிப்படியான அரசு சேவை விண்ணப்ப வழிகாட்டிகள்"
              : "Step-by-Step Public Service Application Guides"}
          </h1>
          <p className="text-sm text-blue-100">
            {lang === "ta"
              ? "கேள்வி-பதில் வடிவில் எளிய தமிழ் மற்றும் ஆங்கில வழிகாட்டுதல்கள்."
              : "Answer-first civic guides with official procedures, timelines, and citations."}
          </p>
        </div>
      </section>
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {guides.map((g) => (
            <article key={g.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <BookOpen className="w-6 h-6 text-[#0066CC]" />
                <h2 className="text-base font-extrabold text-slate-900">
                  <Link href={`${prefixPath}/guides/${g.slug}`} className="hover:text-[#0066CC]">
                    {lang === "ta" ? g.title_ta : g.title_en}
                  </Link>
                </h2>
                <p className="text-xs text-slate-600 line-clamp-3">
                  {lang === "ta" ? g.direct_answer_ta : g.direct_answer_en}
                </p>
              </div>
              <Link
                href={`${prefixPath}/guides/${g.slug}`}
                className="text-xs font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
              >
                <span>{lang === "ta" ? "முழு வழிகாட்டி படிக்க" : "Read Full Guide"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function GuideDetailView({
  guide,
  forcedLocale,
  prefixPath = "",
}: {
  guide: GuideArticleRecord;
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;
  const sourceUrl = sanitizeUrl(guide.official_source_url);
  const sections = lang === "ta" ? guide.body_sections_ta : guide.body_sections_en;
  const steps = lang === "ta" ? guide.steps_ta : guide.steps_en;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "வழிகாட்டிகள்" : "Guides", href: `${prefixPath}/guides` },
          { name: lang === "ta" ? guide.title_ta : guide.title_en },
        ]}
      />
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <article className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#0066CC]">
                {lang === "ta" ? "வெளியீடு:" : "Published:"} {guide.published_at} •{" "}
                {lang === "ta" ? "சரிபார்க்கப்பட்டது:" : "Last Verified:"} {guide.last_verified_date}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {lang === "ta" ? guide.title_ta : guide.title_en}
              </h1>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 text-sm text-slate-800 leading-relaxed">
              {lang === "ta" ? guide.direct_answer_ta : guide.direct_answer_en}
            </div>

            {sections.map((sec, i) => (
              <section key={i} className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-slate-900">{sec.heading}</h2>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{sec.content}</p>
              </section>
            ))}

            <section className="space-y-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ta" ? "விண்ணப்பிக்கும் படிநிலைகள்" : "Step-by-Step Application Process"}
              </h2>
              <ol className="space-y-2">
                {steps.map((st, i) => (
                  <li key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#07152D] text-[#FFB800] text-xs font-extrabold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span>{st}</span>
                  </li>
                ))}
              </ol>
            </section>

            {guide.faqs && guide.faqs.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">FAQs</h2>
                {guide.faqs.map((faq, i) => (
                  <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-sm text-slate-900">
                      {lang === "ta" ? faq.question_ta : faq.question_en}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {lang === "ta" ? faq.answer_ta : faq.answer_en}
                    </p>
                  </div>
                ))}
              </section>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <Link href="/book" className="px-4 py-2.5 rounded-xl bg-[#FFB800] text-[#050505] font-extrabold">
                {lang === "ta" ? "அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு →" : "Book Nearby CSC Slot →"}
              </Link>
              {sourceUrl && (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold inline-flex items-center gap-1"
                >
                  <span>{lang === "ta" ? "அதிகாரப்பூர்வ ஆதாரம்" : "Official Source"}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
