"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { SeoBreadcrumb } from "./SeoBreadcrumb";
import { ScholarshipRecord, SupportedLocale } from "@/types/seo";
import { useLanguage } from "@/context/LanguageContext";
import { sanitizeUrl } from "@/lib/security/sanitize";
import { ArrowRight, CheckCircle2, ExternalLink, FileText, GraduationCap } from "lucide-react";

export function ScholarshipsDirectoryView({
  scholarships,
  forcedLocale,
  prefixPath = "",
}: {
  scholarships: ScholarshipRecord[];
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
          { name: lang === "ta" ? "கல்வி உதவித்தொகைகள்" : "Scholarships" },
        ]}
      />
      <section className="bg-gradient-to-r from-[#07152D] to-[#102A56] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {lang === "ta"
              ? "தமிழ்நாடு மாணவர் கல்வி உதவித்தொகைகள்"
              : "Tamil Nadu Student Scholarships Directory"}
          </h1>
          <p className="text-sm text-blue-100 max-w-3xl">
            {lang === "ta"
              ? "புதுமைப் பெண், தமிழ்ப் புதல்வன் மற்றும் BC/MBC/DNC போஸ்ட் மெட்ரிக் உதவித்தொகைகளின் தகுதி, ஆவணங்கள் & விண்ணப்பிக்கும் முறை."
              : "Verified eligibility criteria, monthly allowances, required documents, and official portals for Tamil Nadu scholarships."}
          </p>
        </div>
      </section>
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {scholarships.map((s) => (
            <article key={s.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                    {s.level}
                  </span>
                  <GraduationCap className="w-5 h-5 text-[#0066CC]" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  <Link href={`${prefixPath}/scholarships/${s.slug}`} className="hover:text-[#0066CC]">
                    {lang === "ta" ? s.title_ta : s.title_en}
                  </Link>
                </h2>
                <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                  {lang === "ta" ? s.amount_ta : s.amount_en}
                </div>
                <p className="text-xs text-slate-600">{lang === "ta" ? s.summary_ta : s.summary_en}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  {lang === "ta" ? "சரிபார்க்கப்பட்டது:" : "Verified:"} {s.last_verified_date}
                </span>
                <Link
                  href={`${prefixPath}/scholarships/${s.slug}`}
                  className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
                >
                  <span>{lang === "ta" ? "விவரம்" : "Details"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ScholarshipDetailView({
  scholarship,
  forcedLocale,
  prefixPath = "",
}: {
  scholarship: ScholarshipRecord;
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;
  const officialUrl = sanitizeUrl(scholarship.official_url);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "உதவித்தொகைகள்" : "Scholarships", href: `${prefixPath}/scholarships` },
          { name: lang === "ta" ? scholarship.title_ta : scholarship.title_en },
        ]}
      />
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <article className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[#0066CC]">
                {lang === "ta" ? scholarship.department_ta : scholarship.department_en}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {lang === "ta" ? scholarship.title_ta : scholarship.title_en}
              </h1>
              <div className="inline-block px-3.5 py-1.5 rounded-xl bg-amber-100 text-amber-950 font-extrabold text-xs">
                {lang === "ta" ? scholarship.amount_ta : scholarship.amount_en}
              </div>
            </div>

            <p className="text-sm text-slate-700 bg-blue-50/70 p-4 rounded-2xl border border-blue-100">
              {lang === "ta" ? scholarship.summary_ta : scholarship.summary_en}
            </p>

            <section className="space-y-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ta" ? "இந்த உதவித்தொகைக்கு யார் தகுதியானவர்கள்?" : "Who is Eligible for This Scholarship?"}
              </h2>
              <ul className="space-y-2">
                {(lang === "ta" ? scholarship.eligibility_ta : scholarship.eligibility_en).map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ta" ? "தேவையான ஆவணங்கள் என்ன?" : "What Documents are Required?"}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(lang === "ta" ? scholarship.documents_ta : scholarship.documents_en).map((doc, i) => (
                  <li key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#0066CC]" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === "ta" ? "விண்ணப்பிக்கும் முறை என்ன?" : "How to Apply Step-by-Step?"}
              </h2>
              <ol className="space-y-2">
                {(lang === "ta" ? scholarship.steps_ta : scholarship.steps_en).map((st, i) => (
                  <li key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#07152D] text-[#FFB800] text-xs font-extrabold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span>{st}</span>
                  </li>
                ))}
              </ol>
            </section>

            {scholarship.faqs && scholarship.faqs.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">FAQs</h2>
                {scholarship.faqs.map((faq, i) => (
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

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                {lang === "ta" ? "சரிபார்க்கப்பட்ட தேதி:" : "Last Verified:"} {scholarship.last_verified_date}
              </span>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/book"
                  className="px-4 py-2.5 rounded-xl bg-[#FFB800] text-[#050505] text-xs font-extrabold"
                >
                  {lang === "ta" ? "CSC ஸ்லாட் முன்பதிவு →" : "Book Nearby CSC Slot →"}
                </Link>
                {officialUrl && (
                  <a
                    href={officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-xl bg-[#07152D] text-white text-xs font-bold inline-flex items-center gap-2"
                  >
                    <span>
                      {lang === "ta" ? "அதிகாரப்பூர்வ உதவித்தொகை தளம்" : "Official Scholarship Portal"}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#FFB800]" />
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
