"use client";

import React, { useState } from "react";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { FeedbackModal } from "@/components/public/FeedbackModal";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { MessageSquare, ShieldCheck, PhoneCall } from "lucide-react";

export default function ContactPage() {
  const { language } = useLanguage();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Header />
      <main id="main-content" className="flex-1 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
              {language === "ta" ? "தொடர்பு மற்றும் கருத்துகள்" : "Contact & Platform Support"}
            </h1>

            <p className="text-sm text-slate-700 leading-relaxed">
              {language === "ta"
                ? "MAKKAL AI (SAISNOVA Technologies) தளத்தில் உள்ள வழிகாட்டிகள், இணைப்புகள் அல்லது தகவல்களில் திருத்தங்கள் தெரிவிக்க கீழே உள்ள கருத்துப் படிவத்தைப் பயன்படுத்தலாம்."
                : "Report outdated official portal links, document updates, or platform feedback directly to the MAKKAL AI (SAISNOVA Technologies) editorial team."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <ShieldCheck className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>
                    {language === "ta" ? "தகவல் & இணைப்புத் திருத்தங்கள்" : "Editorial & Link Corrections"}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {language === "ta"
                    ? "முக்கிய தனிநபர் ஆவணங்களைப் பகிராமல், எங்கள் சுயாதீன ஆசிரியர் குழுவிற்கு திருத்தங்கள் அல்லது ஆலோசனைகளை அனுப்பலாம்."
                    : "Submit a correction or feature request to our independent editorial team without sharing sensitive citizen documents."}
                </p>
                <Button onClick={() => setFeedbackOpen(true)} size="sm" className="rounded-xl mt-2 gap-2">
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>{language === "ta" ? "கருத்துத் தெரிவிக்கவும்" : "Open Feedback Form"}</span>
                </Button>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <PhoneCall className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>
                    {language === "ta" ? "அதிகாரப்பூர்வ அரசு குறைதீர்ப்பு" : "Official Government Grievances"}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {language === "ta" ? (
                    <>
                      விண்ணப்ப நிலை, சான்றிதழ் தாமதம் அல்லது துறை சார்ந்த குறைகளுக்கு தமிழ்நாடு குடிமக்கள் உதவி எண்{" "}
                      <strong>1100</strong> அல்லது <strong>tnesevai.tn.gov.in</strong> தளத்தை அணுகவும்.
                    </>
                  ) : (
                    <>
                      For application status, certificate delays, or department grievances, call the official Tamil Nadu Citizen Helpline{" "}
                      <strong>1100</strong> or visit <strong>tnesevai.tn.gov.in</strong>.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <Footer />
    </div>
  );
}
