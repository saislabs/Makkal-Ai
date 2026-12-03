"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { ShieldCheck, Lock } from "lucide-react";

export default function PrivacyPolicyPage() {
  const { language } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Header />
      <main id="main-content" className="flex-1 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {language === "ta"
                  ? "பூஜ்ஜியத் தரவு சேமிப்பு (Zero-Retention Privacy)"
                  : "Zero-Retention Citizen Privacy"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
              {language === "ta" ? "தனியுரிமைக் கொள்கை (Privacy Policy)" : "Privacy Policy"}
            </h1>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              {language === "ta" ? (
                <>
                  <p>
                    <strong>SAISNOVA Technologies</strong> நிறுவனத்தால் இயக்கப்படும் MAKKAL AI ஒரு தன்னாட்சி பொது தகவல் தளமாகும். குடிமக்களின் தனியுரிமை பூஜ்ஜியத் தரவு சேமிப்பு (Zero-Retention) கட்டமைப்பு மூலம் பாதுகாக்கப்படுகிறது:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong>AI உரையாடல் சேமிப்பு இல்லை:</strong> AI உதவியாளரிடம் கேட்கப்படும் கேள்விகள் தற்காலிகமாக நினைவகத்தில் மட்டுமே செயலாக்கப்பட்டு, ஆதார், பான், தொலைபேசி எண் மற்றும் OTP போன்ற விவரங்கள் தானாக நீக்கப்படுகின்றன.
                    </li>
                    <li>
                      <strong>பதிவு அல்லது கணக்கு தேவையில்லை:</strong> அரசு சேவைகள், தகுதிகள் மற்றும் திட்டங்களைப் பார்க்க எந்தவொரு தனிநபர் பதிவும் தேவையில்லை.
                    </li>
                    <li>
                      <strong>விருப்பக் கருத்துகள் மட்டுமே:</strong> கருத்துப் படிவத்தில் நீங்கள் தாமாகப் பகிரும் ஆலோசனைகள் மட்டுமே தகவல்களைச் சரிபார்க்கச் சேமிக்கப்படும்.
                    </li>
                    <li>
                      <strong>அதிகாரப்பூர்வ தளங்களில் மட்டுமே விண்ணப்பிக்கவும்:</strong> உங்கள் தனிநபர் ஆவணங்கள் மற்றும் OTP எண்களை அதிகாரப்பூர்வ <code>.gov.in</code> / <code>.tn.gov.in</code> இணையதளங்களில் மட்டுமே உள்ளிடவும்.
                    </li>
                  </ul>
                </>
              ) : (
                <>
                  <p>
                    MAKKAL AI (powered by <strong>SAISNOVA Technologies</strong>) operates strictly as an independent public information platform. Citizen privacy is protected through zero-retention session architecture:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong>Zero AI Query Storage:</strong> Questions typed into the AI Assistant are processed ephemerally in memory, scrubbed of Aadhaar, PAN, phone, and OTP patterns, and never stored in Firestore or server logs.
                    </li>
                    <li>
                      <strong>No Citizen Accounts or Profiling:</strong> Public browsing of government services, eligibility rules, and schemes requires zero registration or personal identifiers.
                    </li>
                    <li>
                      <strong>Optional Feedback Only:</strong> Only voluntary submissions sent through the Feedback form are stored for editorial accuracy review, with PII scrubbing applied automatically.
                    </li>
                    <li>
                      <strong>Official Submissions:</strong> Always enter personal records, bank credentials, or OTPs strictly on official <code>.gov.in</code> or <code>.tn.gov.in</code> portals.
                    </li>
                  </ul>
                </>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
              <span>
                {language === "ta" ? (
                  <>
                    உதவி தேவையா?{" "}
                    <Link href="/help" className="text-secondary font-semibold hover:underline">
                      உதவி & ஆதரவு
                    </Link>{" "}
                    அல்லது{" "}
                    <Link href="/contact" className="text-secondary font-semibold hover:underline">
                      தொடர்பு
                    </Link>{" "}
                    பக்கத்தைப் பார்க்கவும்.
                  </>
                ) : (
                  <>
                    Need help? Visit{" "}
                    <Link href="/help" className="text-secondary font-semibold hover:underline">
                      Help & Support
                    </Link>{" "}
                    or{" "}
                    <Link href="/contact" className="text-secondary font-semibold hover:underline">
                      Contact Us
                    </Link>
                    .
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
