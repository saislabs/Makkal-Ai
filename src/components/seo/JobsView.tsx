"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { SeoBreadcrumb } from "./SeoBreadcrumb";
import { GovernmentJob, SupportedLocale } from "@/types/seo";
import { useLanguage } from "@/context/LanguageContext";
import { sanitizeUrl } from "@/lib/security/sanitize";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  Search,
  ShieldAlert,
} from "lucide-react";

const JOB_CATEGORIES = [
  { id: "all", en: "All Notifications", ta: "அனைத்து வேலைகளும்" },
  { id: "tnpsc", en: "TNPSC", ta: "TNPSC" },
  { id: "tnusrb", en: "TNUSRB Police", ta: "TNUSRB காவலர்" },
  { id: "teachers", en: "Teachers (TRB)", ta: "ஆசிரியர் பணி (TRB)" },
  { id: "banking", en: "Banking (IBPS)", ta: "வங்கிப் பணிகள்" },
  { id: "central_govt", en: "Central Govt", ta: "மத்திய அரசு" },
  { id: "state_govt", en: "TN State Govt", ta: "தமிழ்நாடு அரசு" },
];

export function JobsDirectoryView({
  jobs,
  forcedLocale,
  prefixPath = "",
}: {
  jobs: GovernmentJob[];
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;

  const [category, setCategory] = useState("all");
  const [qualification, setQualification] = useState("all");
  const [district, setDistrict] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "closed">("all");
  const [search, setSearch] = useState("");

  const qualifications = useMemo(() => {
    const s = new Set<string>();
    jobs.forEach((j) => s.add(j.qualification));
    return ["all", ...Array.from(s)];
  }, [jobs]);

  const districts = useMemo(() => {
    const s = new Set<string>();
    jobs.forEach((j) => s.add(j.district));
    return ["all", ...Array.from(s)];
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (category !== "all" && j.category !== category) return false;
      if (qualification !== "all" && j.qualification !== qualification) return false;
      if (district !== "all" && j.district !== district) return false;
      if (statusFilter === "active" && j.status !== "active") return false;
      if (statusFilter === "closed" && j.status === "active") return false;
      if (q) {
        const hay = `${j.title_en} ${j.title_ta} ${j.hiring_org_en} ${j.qualification} ${j.district}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, category, qualification, district, statusFilter, search]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "அரசு வேலைவாய்ப்புகள்" : "Government Jobs" },
        ]}
      />

      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {lang === "ta"
              ? "தமிழ்நாடு & மத்திய அரசு வேலைவாய்ப்பு வழிகாட்டி"
              : "Tamil Nadu & Central Government Jobs Guidance"}
          </h1>
          <p className="text-sm text-blue-100 max-w-3xl">
            {lang === "ta"
              ? "TNPSC, TNUSRB, TRB ஆசிரியர் பணிகள், வங்கி மற்றும் மத்திய அரசு தேர்வுகளுக்கான தகுதி, வயது வரம்பு, ஆவணங்கள் மற்றும் அதிகாரப்பூர்வ இணைப்புகள்."
              : "Verified recruitment guides for TNPSC, TNUSRB, TRB, Banking, and Central Government exams with qualification filters, dates, and official portal links."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Disclaimer */}
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {lang === "ta"
                ? "MAKKAL AI ஒரு ஆட்சேர்ப்பு நிறுவனம் அல்ல. அனைத்து விண்ணப்பங்களும் அந்தந்த அதிகாரப்பூர்வ அரசு இணையதளங்களில் மட்டுமே சமர்ப்பிக்கப்பட வேண்டும்."
                : "MAKKAL AI is not a recruitment authority. All applications redirect strictly to the official government examination portal."}
            </span>
          </div>

          {/* Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {JOB_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    category === c.id
                      ? "bg-[#07152D] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {lang === "ta" ? c.ta : c.en}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={lang === "ta" ? "பணி, வாரியம் தேடுக..." : "Search exam or board..."}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <select
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
              >
                {qualifications.map((q) => (
                  <option key={q} value={q}>
                    {q === "all" ? (lang === "ta" ? "அனைத்து தகுதிகளும்" : "All Qualifications") : q}
                  </option>
                ))}
              </select>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d === "all" ? (lang === "ta" ? "அனைத்து மாவட்டங்களும்" : "All Districts") : d}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
              >
                <option value="all">{lang === "ta" ? "அனைத்து நிலைகளும்" : "Active & Closed"}</option>
                <option value="active">{lang === "ta" ? "தற்போதைய அறிவிப்புகள்" : "Active Only"}</option>
                <option value="closed">{lang === "ta" ? "முடிவடைந்தவை" : "Closed / Expired"}</option>
              </select>
            </div>
          </div>

          {/* Job Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((job) => {
              const isActive = job.status === "active";
              return (
                <article
                  key={job.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0066CC]">
                        {lang === "ta" ? job.hiring_org_ta : job.hiring_org_en}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          isActive
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {isActive
                          ? lang === "ta"
                            ? "நடப்பில் உள்ளது"
                            : "Active"
                          : lang === "ta"
                          ? "காலாவதியானது"
                          : "Closed / Expired"}
                      </span>
                    </div>

                    <h2 className="text-lg font-extrabold text-slate-900">
                      <Link href={`${prefixPath}/jobs/${job.slug}`} className="hover:text-[#0066CC]">
                        {lang === "ta" ? job.title_ta : job.title_en}
                      </Link>
                    </h2>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {lang === "ta" ? job.summary_ta : job.summary_en}
                    </p>

                    <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-700 pt-1">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 inline-flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-[#0066CC]" />
                        {job.qualification}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        {job.district}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {job.end_date
                          ? `Closing: ${job.end_date}`
                          : lang === "ta"
                          ? "அதிகாரப்பூர்வ தளம் பார்க்க"
                          : "Refer Official Portal"}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Verified: {job.last_verified_date}</span>
                    <Link
                      href={`${prefixPath}/jobs/${job.slug}`}
                      className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{lang === "ta" ? "முழு விவரம் பார்க்க" : "View Job Guide"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function JobDetailView({
  job,
  relatedJobs,
  forcedLocale,
  prefixPath = "",
}: {
  job: GovernmentJob;
  relatedJobs: GovernmentJob[];
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;
  const isClosed = job.status !== "active";
  const applyUrl = sanitizeUrl(job.official_apply_url);
  const pdfUrl = job.official_notification_pdf ? sanitizeUrl(job.official_notification_pdf) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "அரசு வேலைகள்" : "Jobs", href: `${prefixPath}/jobs` },
          { name: lang === "ta" ? job.title_ta : job.title_en },
        ]}
      />

      <main id="main-content" className="flex-1 py-8 sm:py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {isClosed && (
            <div role="status" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>
                  {lang === "ta"
                    ? "அறிவிப்பு காலாவதியானது / மூடப்பட்டது:"
                    : "Vacancy Closed / Expired Notice:"}
                </strong>{" "}
                {lang === "ta"
                  ? "இந்த ஆட்சேர்ப்பு சுழற்சி முடிந்துவிட்டது. எதிர்காலத் தேர்வுகளுக்குத் தயாராக இந்த வழிகாட்டி குறிப்புக்காக மட்டும் பாதுகாக்கப்பட்டுள்ளது."
                  : "This recruitment cycle has closed (JobPosting structured data has been removed). Historical preparation details remain available for reference."}
              </div>
            </div>
          )}

          {/* Direct Answer & Header Card (AEO-ready) */}
          <article className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0066CC]">
                {lang === "ta" ? job.hiring_org_ta : job.hiring_org_en}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                Last Verified: {job.last_verified_date}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {lang === "ta" ? job.title_ta : job.title_en}
            </h1>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed bg-blue-50/60 border border-blue-100 rounded-2xl p-4">
              {lang === "ta" ? job.summary_ta : job.summary_en}
            </p>

            {/* Key Facts Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Qualification</div>
                <div className="font-extrabold text-slate-900 mt-0.5">{job.qualification}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Age Limit</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {lang === "ta" ? job.age_limit_ta : job.age_limit_en}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Application Dates</div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {job.start_date && job.end_date
                    ? `${job.start_date} → ${job.end_date}`
                    : lang === "ta"
                    ? "அதிகாரப்பூர்வ அறிவிப்பைப் பார்க்கவும்"
                    : "Check Official Notification"}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Location / District</div>
                <div className="font-extrabold text-slate-900 mt-0.5">{job.district}</div>
              </div>
            </div>

            {job.salary_text && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                Pay Scale: {job.salary_text}
              </div>
            )}

            {/* AEO Question H2 Sections */}
            <div className="space-y-6 pt-3 border-t border-slate-100">
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ta"
                    ? "தேர்வு முறை மற்றும் காலியிட விவரம் என்ன?"
                    : "What is the Selection Process and Exam Pattern?"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  {lang === "ta" ? job.exam_info_ta : job.exam_info_en}
                </p>
                <p className="text-xs font-semibold text-slate-700">
                  Vacancies: {job.vacancies_text}
                </p>
                <ul className="space-y-1.5 pt-1">
                  {(lang === "ta" ? job.selection_process_ta : job.selection_process_en).map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ta"
                    ? "விண்ணப்பிக்கத் தேவையான ஆவணங்கள் என்ன?"
                    : "What Documents are Required to Apply?"}
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(lang === "ta" ? job.required_documents_ta : job.required_documents_en).map((doc, i) => (
                    <li key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#0066CC] shrink-0" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ta"
                    ? "அதிகாரப்பூர்வ தளத்தில் விண்ணப்பிப்பது எப்படி?"
                    : "How to Apply via the Official Portal?"}
                </h2>
                <ol className="space-y-2">
                  {(lang === "ta" ? job.guidance_steps_ta : job.guidance_steps_en).map((step, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800">
                      <span className="w-6 h-6 rounded-full bg-[#07152D] text-[#FFB800] text-xs font-extrabold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {job.faqs && job.faqs.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {lang === "ta" ? "அடிக்கடி கேட்கப்படும் கேள்விகள் (FAQs)" : "Frequently Asked Questions"}
                  </h2>
                  <div className="space-y-2">
                    {job.faqs.map((faq, i) => (
                      <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <h3 className="font-bold text-sm text-slate-900">
                          {lang === "ta" ? faq.question_ta : faq.question_en}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600">
                          {lang === "ta" ? faq.answer_ta : faq.answer_en}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Official Links & Authority Disclosure */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2.5">
                {applyUrl && (
                  <a
                    href={applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs font-bold inline-flex items-center gap-2"
                  >
                    <span>{lang === "ta" ? "அதிகாரப்பூர்வ விண்ணப்ப தளம்" : "Apply on Official Portal"}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#FFB800]" />
                  </a>
                )}
                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{lang === "ta" ? "அதிகாரப்பூர்வ அறிவிப்பு" : "Official Notification"}</span>
                  </a>
                )}
              </div>
              <Link
                href="/book"
                className="px-4 py-2.5 rounded-xl bg-[#FFB800] text-[#050505] text-xs font-extrabold hover:bg-amber-300"
              >
                {lang === "ta" ? "CSC உதவிக்கு ஸ்லாட் புக் செய்ய" : "Need Help? Book CSC Slot"}
              </Link>
            </div>
          </article>

          {/* Related Jobs Internal Links */}
          {relatedJobs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                {lang === "ta" ? "தொடர்புடைய அரசு வேலைவாய்ப்புகள்" : "Related Government Recruitments"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {relatedJobs.map((rj) => (
                  <Link
                    key={rj.id}
                    href={`${prefixPath}/jobs/${rj.slug}`}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#0066CC] text-xs space-y-1 transition-colors"
                  >
                    <div className="font-extrabold text-slate-900 line-clamp-2">
                      {lang === "ta" ? rj.title_ta : rj.title_en}
                    </div>
                    <div className="text-slate-500">{rj.qualification}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
