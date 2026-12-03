"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
import { FeedbackModal } from "./FeedbackModal";
import {
  CheckCircle2,
  PhoneCall,
  Globe,
  MessageSquare,
  ShieldAlert,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export const Footer: React.FC = () => {
  const { language, t } = useLanguage();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <>
      <footer className="bg-[#07152D] text-white pt-14 pb-8 border-t border-[#050505]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-white/10">
            {/* Column 1: Brand & Mission (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-[52px] h-[52px] rounded-full flex items-center justify-center shrink-0 drop-shadow-[0_0_16px_rgba(0,140,255,0.35)]">
                  <Image
                    src="/assets/icon-192x192.png"
                    alt="MAKKAL AI Official Logo"
                    width={52}
                    height={52}
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div>
                  <span className="font-extrabold text-2xl tracking-tight text-white">
                    MAKKAL <span className="text-[#FFB800]">AI</span>
                  </span>
                  <div className="text-xs text-blue-200">
                    {language === "ta"
                      ? "தமிழ்நாடு அரசு சேவைகளுக்கான AI வழிகாட்டி"
                      : "Tamil Nadu Public Service AI Assistant"}
                  </div>
                  <div className="text-[10px] text-amber-300/90 font-medium tracking-wide mt-0.5 flex items-center space-x-1">
                    <span>Powered by</span>
                    <strong className="text-white font-semibold">SAISNOVA Technologies</strong>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
                {language === "ta"
                  ? "தமிழ்நாட்டு குடிமக்கள் அரசு சேவைகள், சான்றிதழ்கள், மற்றும் நலத்திட்டங்களை மிக எளிதாக அறிந்து கொள்ள உதவும் தன்னாட்சி வழிகாட்டி தொழில்நுட்ப தளம்."
                  : "An independent civic intelligence platform empowering citizens with verified requirements, eligibility rules, and step-by-step guides for all Tamil Nadu public services."}
              </p>

              {/* Tagline */}
              <div className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-amber-300 border border-white/15">
                {t("tagline")}
              </div>
            </div>

            {/* Column 2: Why MAKKAL AI? (4 cols) */}
            <div className="lg:col-span-4 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                {t("whyMakkalAI")}
              </h2>
              <ul className="space-y-2.5 text-xs sm:text-sm text-blue-100/90">
                <li className="flex items-center space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t("whyPoint1")}</span>
                </li>
                <li className="flex items-center space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t("whyPoint2")}</span>
                </li>
                <li className="flex items-center space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t("whyPoint3")}</span>
                </li>
                <li className="flex items-center space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t("whyPoint4")}</span>
                </li>
              </ul>
            </div>

            {/* Column 3: Need Help & Direct Feedback (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                {t("needHelp")}
              </h2>
              <div className="space-y-2 text-xs sm:text-sm text-blue-100/90">
                <div className="flex items-center space-x-2">
                  <PhoneCall className="w-4 h-4 text-blue-300 shrink-0" />
                  <span>{t("helpline")}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-blue-300 shrink-0" />
                  <a
                    href="https://www.tn.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline text-amber-300"
                  >
                    {t("officialPortal")}
                  </a>
                </div>
              </div>

              {/* Give Feedback Button matching the mockup */}
              <div className="pt-2">
                <Button
                  onClick={() => setFeedbackOpen(true)}
                  variant="outline"
                  size="sm"
                  className="bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl px-4 py-2 flex items-center space-x-2"
                >
                  <MessageSquare className="w-4 h-4 text-amber-300" />
                  <span>{t("giveFeedback")}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Independent Disclaimer Note */}
          <div className="py-4 text-[11px] text-blue-100/80 leading-relaxed border-b border-white/5 flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {language === "ta"
                ? "பொறுப்புத் துறப்பு: MAKKAL AI என்பது குடிமக்களுக்கான தன்னாட்சி தகவல் மற்றும் வழிகாட்டுதல் தொழில்நுட்ப தளமாகும். இது தமிழ்நாடு அரசின் அதிகாரப்பூர்வ இணையதளம் அல்ல. பயனர்கள் அதிகாரப்பூர்வ முடிவுகளுக்கு tn.gov.in தளத்தை அணுகுமாறு பரிந்துரைக்கப்படுகிறார்கள்."
                : "Disclaimer: MAKKAL AI is an independent public-interest technology platform for citizen guidance. It is not affiliated with or endorsed by the Government of Tamil Nadu. For official government transactions, visit tn.gov.in."}
            </span>
          </div>

          {/* Bottom Copyright, Powered By SAISNOVA & Legal Links */}
          <div className="pt-6 flex flex-col md:flex-row items-center justify-between text-xs text-blue-100/90 gap-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2 text-center sm:text-left">
              <span>{t("copyright")}</span>
              <span className="hidden sm:inline text-white/20" aria-hidden="true">•</span>
              <span className="text-[11px] text-blue-100 flex items-center space-x-1">
                <span>Powered by</span>
                <strong className="text-amber-400 font-bold tracking-wide">SAISNOVA Technologies</strong>
              </span>
              <span className="hidden sm:inline text-white/20" aria-hidden="true">•</span>
              <span className="text-[11px] text-blue-100/80">
                {language === "ta" ? "© 2026 MAKKAL AI. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை." : "© 2026 MAKKAL AI. All Rights Reserved."}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6 text-[11px] font-medium">
              <Link href="/about" className="hover:text-white transition-colors">
                {t("about")}
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors">
                {language === "ta" ? "தொடர்புக்கு" : "Contact"}
              </Link>
              <Link href="/help" className="hover:text-white transition-colors">
                {t("help")}
              </Link>
              <Link href="/privacy" className="hover:text-white transition-colors">
                {t("privacyPolicy")}
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors">
                {t("termsOfUse")}
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Citizen Feedback Modal */}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
};
