"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { Button } from "@/components/ui/Button";
import { FeedbackModal } from "@/components/public/FeedbackModal";
import { safeJsonLd } from "@/lib/security/sanitize";
import {
  Bell,
  CalendarCheck2,
  ChevronDown,
  HelpCircle,
  MessageSquare,
  PhoneCall,
  Sparkles,
  Ticket,
} from "lucide-react";

export default function HelpPage() {
  const { language, t } = useLanguage();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const isTa = language === "ta";

  const helplines = [
    {
      title_en: "CM Special Cell Helpline",
      title_ta: "முதல்வரின் சிறப்புப் பிரிவு உதவி எண்",
      number: "1100",
      desc_en: "General citizen grievances & public service assistance",
      desc_ta: "பொதுமக்கள் குறைகள் மற்றும் அரசு சேவை உதவி",
    },
    {
      title_en: "Women Helpline (Kalaignar Magalir)",
      title_ta: "மகளிர் உதவி மையம்",
      number: "181",
      desc_en: "24/7 Women safety, welfare & domestic grievance",
      desc_ta: "24 மணி நேர மகளிர் பாதுகாப்பு மற்றும் நலன் உதவி",
    },
    {
      title_en: "e-Sevai Technical Helpdesk",
      title_ta: "இ-சேவை தொழில்நுட்ப உதவி",
      number: "044-40154000",
      desc_en: "TNeGA citizen portal technical support",
      desc_ta: "தமிழ்நாடு இ-சேவை இணையதள தொழில்நுட்ப உதவி",
    },
    {
      title_en: "Farmer Advisory Toll-Free",
      title_ta: "உழவர் ஆலோசனை இலவச எண்",
      number: "1551",
      desc_en: "Crop loans, subsidies, and Kisan advice",
      desc_ta: "பயிர் கடன், மானியம் மற்றும் வேளாண் ஆலோசனை",
    },
    {
      title_en: "Medical Health Helpline",
      title_ta: "மருத்துவ உதவி மையம்",
      number: "104",
      desc_en: "Health advice & CMCHIS insurance assistance",
      desc_ta: "மருத்துவ ஆலோசனை மற்றும் காப்பீட்டு உதவி",
    },
    {
      title_en: "Cyber Crime & Scam Reporting",
      title_ta: "சைபர் மோசடி & போலி இணைப்பு புகார்",
      number: "1930",
      desc_en: "Report fake WhatsApp APKs, ration scams & online fraud",
      desc_ta: "போலி வாட்ஸ்அப் APK மற்றும் ஆன்லைன் மோசடி புகார் எண்",
    },
  ];

  const faqs = [
    {
      q_en: "How does MAKKAL AI's 5-minute movie-style Online CSC Slot Booking work?",
      q_ta: "மக்கள் AI-யின் 5 நிமிட ஆன்லைன் CSC ஸ்லாட் முன்பதிவு எப்படி செயல்படுகிறது?",
      a_en: "Select any service and tap 'Book Nearby CSC Slot' (or visit /book). Choose an Admin-verified CSC center near you, select a time slot and desk (e.g. V1, V2), and lock that seat exclusively for 5 minutes while entering your name and phone number. Once submitted, the CSC operator approves or schedules your slot and you can track live queue wait time at /track.",
      a_ta: "எந்தவொரு சேவையையும் தொட்டு 'அருகிலுள்ள CSC ஸ்லாட் முன்பதிவு' (அல்லது /book) பக்கத்திற்குச் செல்லுங்கள். அங்கீகரிக்கப்பட்ட CSC மையம், தேதி, நேரம் மற்றும் கவுண்டர் இருக்கையை (V1, V2) தேர்ந்தெடுத்தவுடன் அது உங்களுக்காக 5 நிமிடங்கள் பிரத்யேகமாக லாக் செய்யப்படும். முன்பதிவு செய்ததும் CSC மைய ஒப்புதல் மற்றும் நேரடி காத்திருப்பு நேரத்தை /track பக்கத்தில் அறியலாம்.",
    },
    {
      q_en: "How is a CSC center verified before appearing on MAKKAL AI?",
      q_ta: "CSC மையங்கள் மக்கள் AI தளத்தில் எப்படி சரிபார்க்கப்பட்டு இணைக்கப்படுகின்றன?",
      a_en: "Every CSC / e-Sevai partner registers with their official CSC ID code, district, full address, counter capacity, and contact details at /csc/register. Their account remains in Admin Approval Waiting mode until a MAKKAL AI Administrator verifies and approves the center.",
      a_ta: "ஒவ்வொரு CSC மையமும் தங்களின் CSC குறியீடு, மாவட்டம், முகவரி மற்றும் கவுண்டர் விவரங்களுடன் /csc/register வழியாகப் பதிவு செய்கிறது. Admin சரிபார்த்து ஒப்புதல் அளித்த பின்னரே அமையம் பொதுப் பட்டியலில் தோன்றும்.",
    },
    {
      q_en: "What is a CAN Number and why is it needed for Tamil Nadu e-Sevai?",
      q_ta: "CAN (Citizen Access Number) எண் என்றால் என்ன? அது ஏன் தேவைப்படுகிறது?",
      a_en: "CAN (Citizen Access Number) is a unique 13-digit identification number assigned to a citizen by the Tamil Nadu e-Governance Agency (TNeGA). It stores your verified demographic details and family tree so that you do not need to repeatedly enter your name and address for different revenue certificate applications.",
      a_ta: "CAN எண் என்பது தமிழ்நாடு மின்னாளுமை முகமையால் (TNeGA) வழங்கப்படும் 13 இலக்க தனித்துவ எண். இது குடிமகனின் அடிப்படை விவரங்களை சேமித்து வைப்பதால், ஒவ்வொரு சான்றிதழ் விண்ணப்பத்திற்கும் மீண்டும் மீண்டும் தகவல்களை உள்ளிட வேண்டியதில்லை.",
    },
    {
      q_en: "How can I track the status of my e-Sevai certificate application?",
      q_ta: "எனது இ-சேவை சான்றிதழ் விண்ணப்பத்தின் நிலையை எப்படி அறிவது?",
      a_en: "Visit tnesevai.tn.gov.in and click on 'Check Application Status'. Enter your Application Reference Number (provided on your receipt starting with TN-...) to see if it is pending with the VAO, RI, or Tahsildar.",
      a_ta: "tnesevai.tn.gov.in தளத்திற்குச் சென்று 'Check Application Status' என்பதைத் தேர்ந்தெடுத்து, உங்கள் விண்ணப்ப ரசீதில் உள்ள குறிப்பு எண்ணை (TN-...) உள்ளிட்டால் VAO அல்லது தாசில்தார் ஒப்புதல் நிலையை அறியலாம்.",
    },
    {
      q_en: "What should I do if my certificate application is rejected?",
      q_ta: "எனது சான்றிதழ் விண்ணப்பம் நிராகரிக்கப்பட்டால் என்ன செய்ய வேண்டும்?",
      a_en: "If rejected, the Tahsildar will state the exact administrative reason in the rejection order (e.g. illegible scan, discrepancy in salary slip). You can file an appeal online within 30 days or correct the missing document and apply again.",
      a_ta: "நிராகரிக்கப்பட்டதற்கான காரணத்தை இணையதளத்தில் பார்த்து அறியலாம் (எ.கா. தெளிவற்ற ஆவணம் அல்லது வருமான முரண்பாடு). 30 நாட்களுக்குள் மேல்முறையீடு செய்யலாம் அல்லது குறைகளை சரிசெய்து மீண்டும் விண்ணப்பிக்கலாம்.",
    },
    {
      q_en: "Is the digitally signed certificate downloaded online valid for government jobs and college admissions?",
      q_ta: "இணையத்தில் பதிவிறக்கம் செய்யப்படும் டிஜிட்டல் சான்றிதழ் அதிகாரப்பூர்வமாக செல்லுபடியாகுமா?",
      a_en: "YES. As per Government of Tamil Nadu circulars, digitally signed certificates with QR code issued through e-Sevai have full legal validity under the Information Technology Act. No physical rubber stamp or manual ink signature is required.",
      a_ta: "ஆம். QR குறியீடு மற்றும் டிஜிட்டல் கையொப்பத்துடன் இ-சேவை மூலம் வழங்கப்படும் சான்றிதழ்கள் அனைத்தும் தகவல் தொழில்நுட்ப சட்டத்தின்படி 100% செல்லுபடியாகும். தனி முத்திரையோ கைப்பட கையொப்பமோ தேவையில்லை.",
    },
    {
      q_en: "What is the 'My Day' Daily Updates feed on the homepage?",
      q_ta: "முகப்புப் பக்கத்தில் உள்ள 'My Day' தினசரி அறிவிப்புகள் என்றால் என்ன?",
      a_en: "My Day publishes Admin-verified daily Tamil Nadu govt news, job exam alerts (Opportunity Radar), scholarship deadlines (Smart Reminders), district alerts, and cyber scam warnings. You can filter by your district and bookmark items locally.",
      a_ta: "My Day பிரிவில் Admin சரிபார்த்த தினசரி அரசு செய்திகள், வேலைவாய்ப்பு எச்சரிக்கைகள், கல்வி உதவித்தொகை கடைசித் தேதிகள் மற்றும் போலி APK/WhatsApp எச்சரிக்கைகள் தினமும் வெளியிடப்படுகின்றன.",
    },
    {
      q_en: "Does MAKKAL AI charge any money from citizens or store Aadhaar/OTP data?",
      q_ta: "மக்கள் AI குடிமக்களிடம் கட்டணம் வசூலிக்கிறதா அல்லது ஆதார்/OTP விவரங்களைச் சேமிக்கிறதா?",
      a_en: "No. MAKKAL AI is 100% free for citizens, collects zero application fees, and uses zero-retention AI processing where Aadhaar, PAN, phone, and OTP patterns are automatically scrubbed.",
      a_ta: "இல்லை. மக்கள் AI குடிமக்களுக்கு 100% இலவசமானது. நாங்கள் எந்தக் கட்டணமும் வசூலிப்பதில்லை; AI கேள்விகளில் ஆதார், பான், OTP விவரங்கள் எதுவும் சேமிக்கப்படுவதில்லை.",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <Header />

      {/* Hero Header */}
      <section className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0052B4] text-white py-11">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5 text-center">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-blue-200 flex items-center justify-center gap-1.5">
            <Link href="/" className="hover:text-white">
              {t("home")}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300">{t("help")}</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {isTa ? "குடிமக்கள் உதவி & ஆதரவு மையம்" : "Citizen Help, Helplines & FAQs"}
          </h1>
          <p className="text-blue-100/90 max-w-2xl mx-auto text-sm sm:text-base">
            {isTa
              ? "அரசு இலவச உதவி எண்கள், CSC ஸ்லாட் முன்பதிவு விளக்கம் மற்றும் அடிக்கடி கேட்கப்படும் கேள்விகளுக்கான முழுமையான வழிகாட்டி."
              : "Official Tamil Nadu helplines, CSC slot booking walkthroughs, e-Sevai troubleshooting, and verified answers."}
          </p>
        </div>
      </section>

      <main id="main-content" className="flex-1 py-10 sm:py-12 min-w-0">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: isTa ? f.q_ta : f.q_en,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: isTa ? f.a_ta : f.a_en,
                },
              })),
            }),
          }}
        />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Quick Citizen Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              href="/book"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#0066CC] shadow-sm flex flex-col gap-1.5 transition-all"
            >
              <CalendarCheck2 className="w-5 h-5 text-[#0066CC]" />
              <div className="font-extrabold text-xs sm:text-sm text-slate-900">
                {isTa ? "CSC ஸ்லாட் முன்பதிவு" : "Book CSC Slot"}
              </div>
              <div className="text-[11px] text-slate-500">
                {isTa ? "5 நிமிட இருக்கை லாக்" : "5-min online hold"}
              </div>
            </Link>
            <Link
              href="/track"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#0066CC] shadow-sm flex flex-col gap-1.5 transition-all"
            >
              <Ticket className="w-5 h-5 text-emerald-600" />
              <div className="font-extrabold text-xs sm:text-sm text-slate-900">
                {isTa ? "டிக்கெட் நிலை அறிய" : "Track My Ticket"}
              </div>
              <div className="text-[11px] text-slate-500">
                {isTa ? "நேரடி வரிசை நேரம்" : "Live queue & status"}
              </div>
            </Link>
            <Link
              href="/assistant"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#0066CC] shadow-sm flex flex-col gap-1.5 transition-all"
            >
              <Sparkles className="w-5 h-5 text-amber-500" />
              <div className="font-extrabold text-xs sm:text-sm text-slate-900">
                {isTa ? "AI உதவியாளர்" : "Ask MAKKAL AI"}
              </div>
              <div className="text-[11px] text-slate-500">
                {isTa ? "தமிழ் & ஆங்கிலம்" : "Instant free answers"}
              </div>
            </Link>
            <Link
              href="/daily-updates?tab=scam_alert"
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-rose-300 shadow-sm flex flex-col gap-1.5 transition-all"
            >
              <Bell className="w-5 h-5 text-rose-600" />
              <div className="font-extrabold text-xs sm:text-sm text-slate-900">
                {isTa ? "போலி எச்சரிக்கைகள்" : "Scam Alerts"}
              </div>
              <div className="text-[11px] text-slate-500">
                {isTa ? "பாதுகாப்பு அறிவிப்புகள்" : "Stay safe online"}
              </div>
            </Link>
          </div>

          {/* Emergency & Official Helplines Grid */}
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 mb-5 flex items-center space-x-2">
              <PhoneCall className="w-5 h-5 text-secondary" />
              <span>{isTa ? "அரசு இலவச உதவி எண்கள்" : "Official Government Helplines"}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {helplines.map((h, idx) => (
                <div
                  key={idx}
                  className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2 hover:border-secondary transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm">
                      {isTa ? h.title_ta : h.title_en}
                    </span>
                    <a
                      href={`tel:${h.number}`}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold text-xs flex items-center space-x-1 shrink-0"
                    >
                      <PhoneCall className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                      <span>{h.number}</span>
                    </a>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isTa ? h.desc_ta : h.desc_en}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* FAQ Accordion */}
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 mb-5 flex items-center space-x-2">
              <HelpCircle className="w-5 h-5 text-secondary" />
              <span>
                {isTa ? "அடிக்கடி கேட்கப்படும் கேள்விகள்" : "Frequently Asked Questions (FAQs)"}
              </span>
            </h2>

            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm">
              {faqs.map((faq, idx) => (
                <div key={idx} className="p-4 sm:p-5">
                  <button
                    type="button"
                    aria-expanded={openFaq === idx}
                    aria-controls={`faq-panel-${idx}`}
                    id={`faq-btn-${idx}`}
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full flex items-center justify-between text-left font-bold text-slate-900 text-sm sm:text-base group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-lg"
                  >
                    <span>{isTa ? faq.q_ta : faq.q_en}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-5 h-5 text-slate-500 group-hover:text-secondary transition-transform shrink-0 ml-2 ${
                        openFaq === idx ? "rotate-180 text-secondary" : ""
                      }`}
                    />
                  </button>

                  {openFaq === idx && (
                    <div
                      id={`faq-panel-${idx}`}
                      role="region"
                      aria-labelledby={`faq-btn-${idx}`}
                      className="mt-3 text-xs sm:text-sm text-slate-700 leading-relaxed pt-2 border-t border-slate-50"
                    >
                      {isTa ? faq.a_ta : faq.a_en}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Give Feedback & Assistance Box */}
          <div className="bg-gradient-to-r from-[#07152D] via-[#102A56] to-[#0066CC] text-white rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg">
            <div className="space-y-2 text-center sm:text-left">
              <h3 className="text-xl font-extrabold text-white">
                {isTa ? "தகவல்களில் ஏதேனும் திருத்தம் உள்ளதா?" : "Have suggestions or found an update?"}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
                {isTa
                  ? "எங்கள் தளத்தின் துல்லியத்தை மேலும் அதிகரிக்க உங்கள் கருத்துக்களை நேரடியாக எங்களுடன் பகிருங்கள்."
                  : "Help us keep public service information, fees, and CSC listings 100% accurate for citizens across Tamil Nadu."}
              </p>
              <div className="text-[11px] text-blue-200/90 font-medium pt-1">
                MAKKAL AI Platform • Powered by <strong className="text-amber-300 font-semibold">SAISNOVA Technologies</strong>
              </div>
            </div>
            <Button
              onClick={() => setFeedbackOpen(true)}
              variant="accent"
              size="lg"
              className="shrink-0 font-bold rounded-xl"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              <span>{t("giveFeedback")}</span>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}
