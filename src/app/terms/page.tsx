"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { Scale } from "lucide-react";

export default function TermsPage() {
  const { language } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Header />
      <main id="main-content" className="flex-1 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 text-secondary border border-blue-200 text-xs font-bold">
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {language === "ta"
                  ? "சுயாதீன பொது தகவல் அறிவிப்பு"
                  : "Independent Public Information Notice"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
              {language === "ta" ? "பயன்பாட்டு விதிமுறைகள் (Terms & Conditions)" : "Terms & Conditions"}
            </h1>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              {language === "ta" ? (
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>அரசு சாரா தன்னாட்சி தளம்:</strong> MAKKAL AI, <strong>SAISNOVA Technologies</strong> நிறுவனத்தால் பொதுமக்கள் வழிகாட்டுதலுக்காக உருவாக்கப்பட்டது. இது தமிழ்நாடு அரசு அல்லது இந்திய அரசின் அதிகாரப்பூர்வ இணையதளம் அல்ல.
                  </li>
                  <li>
                    <strong>அதிகாரப்பூர்வ ஆதார விதி:</strong> கட்டணங்கள், அரசாணைகள் மற்றும் தகுதி விதிகள் பொது அறிவிப்புகளிலிருந்து தொகுக்கப்பட்டவை. இறுதி விண்ணப்பத்திற்கு முன் இணைக்கப்பட்டுள்ள அரசு இணையதளத்தில் சமீபத்திய விதிகளைச் சரிபார்க்கவும்.
                  </li>
                  <li>
                    <strong>கட்டணம் வசூலிக்கப்படுவதில்லை:</strong> MAKKAL AI எந்தவொரு அரசுக் கட்டணத்தையும் வசூலிப்பதில்லை அல்லது குடிமக்கள் சார்பாக விண்ணப்பங்களைச் சமர்ப்பிப்பதில்லை.
                  </li>
                </ul>
              ) : (
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Non-Government Affiliation:</strong> MAKKAL AI is built and operated by <strong>SAISNOVA Technologies</strong> as an independent citizen guidance directory. It is not affiliated with or endorsed by the Government of Tamil Nadu or Government of India.
                  </li>
                  <li>
                    <strong>Authoritative Source Rule:</strong> Statutory fees, deadlines, Gazette Orders, and scheme eligibility criteria are compiled from public notifications. Citizens must verify latest official notices on the linked government portal before final submission.
                  </li>
                  <li>
                    <strong>No Fee Collection:</strong> MAKKAL AI never collects government fees, processes payments, or submits applications on behalf of citizens.
                  </li>
                </ul>
              )}
            </div>

            <div className="pt-2 text-xs text-slate-600">
              {language === "ta" ? (
                <>
                  மேலும் பார்க்க:{" "}
                  <Link href="/privacy" className="text-secondary font-semibold hover:underline">
                    தனியுரிமைக் கொள்கை
                  </Link>{" "}
                  •{" "}
                  <Link href="/about" className="text-secondary font-semibold hover:underline">
                    எங்களைப் பற்றி
                  </Link>
                </>
              ) : (
                <>
                  See also:{" "}
                  <Link href="/privacy" className="text-secondary font-semibold hover:underline">
                    Privacy Policy
                  </Link>{" "}
                  •{" "}
                  <Link href="/about" className="text-secondary font-semibold hover:underline">
                    About MAKKAL AI
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
