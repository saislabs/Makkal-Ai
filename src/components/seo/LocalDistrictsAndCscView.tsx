"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { SeoBreadcrumb } from "./SeoBreadcrumb";
import { DistrictProfile, SupportedLocale } from "@/types/seo";
import { PublicCscCenter } from "@/types/csc";
import { useLanguage } from "@/context/LanguageContext";
import { sanitizeUrl } from "@/lib/security/sanitize";
import { ArrowRight, Building2, Clock, ExternalLink, MapPin, PhoneCall, Star } from "lucide-react";

export function DistrictsDirectoryView({
  districts,
  forcedLocale,
  prefixPath = "",
}: {
  districts: DistrictProfile[];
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
          { name: lang === "ta" ? "மாவட்ட சேவைகள்" : "Tamil Nadu Districts" },
        ]}
      />
      <section className="bg-gradient-to-r from-[#07152D] to-[#102A56] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {lang === "ta"
              ? "மாவட்ட வாரியான தமிழ்நாடு அரசு சேவைகள்"
              : "District-Wise Tamil Nadu Public Service Guides"}
          </h1>
          <p className="text-sm text-blue-100">
            {lang === "ta"
              ? "உங்கள் மாவட்டத்தின் பிரபல சேவைகள், மாவட்ட இணையதளங்கள் மற்றும் அங்கீகரிக்கப்பட்ட CSC மையங்கள்."
              : "Explore verified government services, district collectorate portals, and approved CSC centres across Tamil Nadu."}
          </p>
        </div>
      </section>
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {districts.map((d) => (
            <article key={d.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-[#0066CC]">{d.region_en}</span>
                  <MapPin className="w-5 h-5 text-amber-500" />
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  <Link href={`${prefixPath}/districts/${d.slug}`} className="hover:text-[#0066CC]">
                    {lang === "ta" ? `${d.name_ta} (${d.name_en})` : `${d.name_en} District Services`}
                  </Link>
                </h2>
                <p className="text-xs text-slate-600 line-clamp-3">
                  {lang === "ta" ? d.overview_ta : d.overview_en}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <Link
                  href={`${prefixPath}/csc-centres/${d.slug}`}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  {lang === "ta" ? "CSC மையங்கள் →" : "CSC Centres →"}
                </Link>
                <Link
                  href={`${prefixPath}/districts/${d.slug}`}
                  className="font-extrabold text-[#0066CC] hover:underline inline-flex items-center gap-1"
                >
                  <span>{lang === "ta" ? "விவரம் பார்க்க" : "Explore"}</span>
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

export function DistrictDetailView({
  district,
  centers,
  forcedLocale,
  prefixPath = "",
}: {
  district: DistrictProfile;
  centers: PublicCscCenter[];
  forcedLocale?: SupportedLocale;
  prefixPath?: string;
}) {
  const { language: ctxLang } = useLanguage();
  const lang = forcedLocale || ctxLang;
  const portalUrl = sanitizeUrl(district.collectorate_portal);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <SeoBreadcrumb
        items={[
          { name: lang === "ta" ? "முகப்பு" : "Home", href: `${prefixPath}/` || "/" },
          { name: lang === "ta" ? "மாவட்டங்கள்" : "Districts", href: `${prefixPath}/districts` },
          { name: lang === "ta" ? district.name_ta : district.name_en },
        ]}
      />
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <article className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {lang === "ta"
                ? `${district.name_ta} மாவட்ட அரசு சேவைகள் & CSC மையங்கள்`
                : `Government Service Guidance & CSC Centres in ${district.name_en}`}
            </h1>
            <p className="text-sm text-slate-700 bg-blue-50/70 p-4 rounded-2xl border border-blue-100">
              {lang === "ta" ? district.overview_ta : district.overview_en}
            </p>

            <div className="flex flex-wrap gap-3 text-xs">
              {portalUrl && (
                <a
                  href={portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#07152D] text-white font-bold inline-flex items-center gap-1.5"
                >
                  <span>
                    {lang === "ta"
                      ? `${district.name_ta} அதிகாரப்பூர்வ மாவட்ட தளம்`
                      : `${district.name_en} Official District Portal`}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#FFB800]" />
                </a>
              )}
              <Link
                href={`${prefixPath}/csc-centres/${district.slug}`}
                className="px-4 py-2.5 rounded-xl bg-[#FFB800] text-[#050505] font-extrabold"
              >
                {lang === "ta"
                  ? `${district.name_ta} CSC மையங்கள் (${centers.length}) →`
                  : `View ${district.name_en} CSC Centres (${centers.length}) →`}
              </Link>
            </div>

            {centers.length > 0 ? (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {lang === "ta"
                    ? `${district.name_ta} மாவட்ட அங்கீகரிக்கப்பட்ட CSC மையங்கள்`
                    : `Verified Approved CSC Centres in ${district.name_en}`}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {centers.map((c) => (
                    <div key={c.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-extrabold text-slate-900 text-sm">
                          {lang === "ta" && c.centerName_ta ? c.centerName_ta : c.centerName}
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-600" />
                          {c.rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-slate-600">{c.address} – {c.pincode}</p>
                      <div className="flex flex-wrap gap-3 text-slate-700 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#0066CC]" />
                          {c.openTime} – {c.closeTime}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                          {c.phone}
                        </span>
                      </div>
                      <div className="pt-1">
                        <Link href="/book" className="text-[#0066CC] font-extrabold hover:underline">
                          {lang === "ta" ? "கவுண்டர் ஸ்லாட் முன்பதிவு →" : "Book Counter Slot →"}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {lang === "ta"
                  ? `${district.name_ta} மாவட்டத்தில் தற்போது அங்கீகரிக்கப்பட்ட CSC மையங்கள் பட்டியலிடப்படவில்லை. Admin சரிபார்ப்புக்குப் பிறகு மையங்கள் இங்கே தானாகத் தோன்றும்.`
                  : `No verified CSC centres are currently listed for ${district.name_en}. Approved partners appear here automatically after Admin verification.`}
              </div>
            )}

            {district.faqs && district.faqs.length > 0 && (
              <section className="space-y-2 pt-3 border-t border-slate-100">
                <h2 className="text-lg font-extrabold text-slate-900">FAQs</h2>
                {district.faqs.map((faq, i) => (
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
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function CscCentresDirectoryView({
  districtName,
  centers,
  availableDistricts,
  forcedLocale,
  prefixPath = "",
}: {
  districtName?: string;
  centers: PublicCscCenter[];
  availableDistricts: string[];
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
          { name: lang === "ta" ? "CSC மையங்கள்" : "CSC Centres", href: `${prefixPath}/csc-centres` },
          ...(districtName ? [{ name: districtName }] : []),
        ]}
      />
      <section className="bg-gradient-to-r from-[#07152D] to-[#102A56] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {districtName
              ? lang === "ta"
                ? `${districtName} மாவட்ட அங்கீகரிக்கப்பட்ட CSC மையங்கள்`
                : `Verified CSC Centres in ${districtName}, Tamil Nadu`
              : lang === "ta"
              ? "தமிழ்நாடு அங்கீகரிக்கப்பட்ட CSC மையங்கள் பட்டியல்"
              : "Verified CSC & e-Sevai Service Centres in Tamil Nadu"}
          </h1>
          <p className="text-sm text-blue-100">
            {lang === "ta"
              ? "கீழே உள்ள அனைத்து மையங்களும் சரிபார்க்கப்பட்ட முகவரி, வேலை நேரம் மற்றும் Admin ஒப்புதல் கொண்டவை."
              : "All centres listed below have verified addresses, working hours, and Admin approval."}
          </p>
        </div>
      </section>
      <main id="main-content" className="flex-1 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap gap-2">
            <Link
              href={`${prefixPath}/csc-centres`}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                !districtName ? "bg-[#07152D] text-white border-[#07152D]" : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              {lang === "ta" ? "அனைத்து மாவட்டங்களும்" : "All Approved Districts"}
            </Link>
            {availableDistricts.map((d) => {
              const slug = d.toLowerCase().replace(/\s+/g, "-");
              const active = districtName?.toLowerCase() === d.toLowerCase();
              return (
                <Link
                  key={d}
                  href={`${prefixPath}/csc-centres/${slug}`}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    active ? "bg-[#07152D] text-white border-[#07152D]" : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  {d}
                </Link>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {centers.map((c) => (
              <article key={c.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0066CC]">
                    <Building2 className="w-4 h-4" />
                    <span>{c.cscCode}</span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {lang === "ta" ? "Admin சரிபார்த்தது" : "Admin Verified"}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {lang === "ta" && c.centerName_ta ? c.centerName_ta : c.centerName}
                </h2>
                <p className="text-xs text-slate-600">{c.address}, {c.district} – {c.pincode}</p>
                <div className="text-xs text-slate-700 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#0066CC]" />
                    <span>
                      {lang === "ta" ? "வேலை நேரம்:" : "Working Hours:"} {c.openTime} – {c.closeTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {lang === "ta" ? "தொடர்பு:" : "Contact:"} {c.phone}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {lang === "ta" ? "கவுண்டர்கள்:" : "Counters:"} {c.countersCount} •{" "}
                    {c.supportsOnline ? (lang === "ta" ? "ஆன்லைன் & " : "Online Assisted & ") : ""}
                    {c.supportsOffline ? (lang === "ta" ? "நேரடி" : "Walk-in") : ""} •{" "}
                    {lang === "ta" ? "சரிபார்ப்பு:" : "Verified:"} {c.approvedAt?.slice(0, 10) || c.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.centerName} ${c.address} ${c.district} ${c.pincode}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-slate-700 hover:text-[#0066CC]"
                  >
                    {lang === "ta" ? "வரைபடத்தில் பார்க்க →" : "View Map →"}
                  </a>
                  <Link href="/book" className="px-3 py-1.5 rounded-lg bg-[#FFB800] text-[#050505] font-extrabold">
                    {lang === "ta" ? "ஸ்லாட் முன்பதிவு" : "Book Slot"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
