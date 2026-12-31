"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

export type Language = "ta" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const translations: Record<string, { en: string; ta: string }> = {
  // Brand & Header
  siteTitle: {
    en: "MAKKAL AI",
    ta: "மக்கள் AI",
  },
  siteSubtitle: {
    en: "Tamil Nadu Public Service AI Assistant",
    ta: "தமிழ்நாடு அரசு சேவைகளுக்கான AI வழிகாட்டி",
  },
  tagline: {
    en: "Discover. Understand. Access.",
    ta: "கண்டறியுங்கள். புரிந்துகொள்ளுங்கள். அணுகுங்கள்.",
  },
  home: {
    en: "Home",
    ta: "முகப்பு",
  },
  services: {
    en: "Government Services",
    ta: "அரசு சேவைகள்",
  },
  schemes: {
    en: "Government Schemes",
    ta: "அரசு நலத்திட்டங்கள்",
  },
  about: {
    en: "About",
    ta: "எங்களைப் பற்றி",
  },
  help: {
    en: "Help & Support",
    ta: "உதவி & ஆதரவு",
  },
  login: {
    en: "Admin Login",
    ta: "நிர்வாகி உள்நுழைவு",
  },
  adminDashboard: {
    en: "Admin Dashboard",
    ta: "நிர்வாக பலகை",
  },

  // Hero Section
  heroTamilHeadline: {
    en: "Government Services Now in Your Hands!",
    ta: "அரசு சேவைகள் இப்போது உங்கள் கையில்!",
  },
  heroDescription: {
    en: "MAKKAL AI – Your intelligent guide to Tamil Nadu government services, welfare schemes, eligibility rules, and official application procedures.",
    ta: "MAKKAL AI – தமிழ்நாட்டு மக்களுக்கு அரசு சேவைகளுக்கான உங்கள் AI வழிகாட்டி",
  },
  searchPlaceholder: {
    en: "e.g. How to get Income Certificate?",
    ta: "எ.கா. வருமானச் சான்றிதழ் எப்படி பெறுவது?",
  },
  searchBtn: {
    en: "Search",
    ta: "தேடுக",
  },
  askAIBtn: {
    en: "Ask MAKKAL AI",
    ta: "AI உதவியாளரிடம் கேளுங்கள்",
  },

  // Categories
  catGovServices: {
    en: "Government Services",
    ta: "அரசு சேவைகள்",
  },
  catGovSchemes: {
    en: "Government Schemes",
    ta: "அரசு திட்டங்கள்",
  },
  catEligibility: {
    en: "Eligibility Guidance",
    ta: "தகுதி வழிகாட்டுதல்",
  },
  catDocuments: {
    en: "Document Checklist",
    ta: "தேவையான ஆவணங்கள்",
  },
  catGuides: {
    en: "Application Guides",
    ta: "விண்ணப்பிக்கும் முறை",
  },
  catAIAssistant: {
    en: "AI Assistant (Tamil & English)",
    ta: "AI வழிகாட்டி (தமிழ் & ஆங்கிலம்)",
  },

  // Popular Services section
  popularServicesTitle: {
    en: "Popular Services",
    ta: "பிரபலமான சேவைகள்",
  },
  viewAll: {
    en: "View All",
    ta: "அனைத்தும் காண்க",
  },

  // Trust section
  trustVerified: {
    en: "Verified Information",
    ta: "சரிபார்க்கப்பட்ட தகவல்",
  },
  lastUpdated: {
    en: "Last Updated",
    ta: "கடைசியாக புதுப்பிக்கப்பட்டது",
  },
  sourceGovTN: {
    en: "Source: Government of Tamil Nadu",
    ta: "மூலம்: தமிழ்நாடு அரசு",
  },
  disclaimerNotice: {
    en: "MAKKAL AI is an independent civic information platform providing guidance based on publicly available official notifications. We do not process government applications directly.",
    ta: "மக்கள் AI என்பது பொது மக்களுக்கு உதவும் தன்னாட்சி வழிகாட்டி தளம். அதிகாரப்பூர்வ அறிவிப்புகளின் அடிப்படையில் தகவல்களை வழங்குகிறது.",
  },

  // Footer
  whyMakkalAI: {
    en: "Why MAKKAL AI?",
    ta: "ஏன் மக்கள் AI?",
  },
  whyPoint1: {
    en: "Verified Government Information",
    ta: "சரிபார்க்கப்பட்ட அரசுத் தகவல்கள்",
  },
  whyPoint2: {
    en: "Easy Understanding in Tamil & English",
    ta: "தமிழ் மற்றும் ஆங்கிலத்தில் எளிய விளக்கம்",
  },
  whyPoint3: {
    en: "One Platform for All Services",
    ta: "அனைத்து சேவைகளுக்கும் ஒரே தளம்",
  },
  whyPoint4: {
    en: "Secure & Reliable Guidance",
    ta: "பாதுகாப்பான மற்றும் நம்பகமான வழிகாட்டுதல்",
  },
  needHelp: {
    en: "Need Help?",
    ta: "உதவி தேவையா?",
  },
  helpline: {
    en: "CM Helpline: 1100",
    ta: "முதல்வர் உதவி எண்: 1100",
  },
  officialPortal: {
    en: "Official TN Portal: tn.gov.in",
    ta: "அதிகாரப்பூர்வ தளம்: tn.gov.in",
  },
  giveFeedback: {
    en: "Give Feedback",
    ta: "கருத்து தெரிவிக்க",
  },
  copyright: {
    en: "MAKKAL AI – Technology for Every Citizen.",
    ta: "MAKKAL AI – ஒவ்வொரு குடிமகனுக்கும் நவீன தொழில்நுட்பம்.",
  },
  privacyPolicy: {
    en: "Privacy Policy",
    ta: "தனியுரிமைக் கொள்கை",
  },
  termsOfUse: {
    en: "Terms of Use",
    ta: "பயன்பாட்டு விதிமுறைகள்",
  },
};

const LanguageContext = createContext<LanguageContextType>({
  language: "ta",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key: string) => key,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>("ta");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === "/ta" || pathname?.startsWith("/ta/")) {
      setLanguageState("ta");
      localStorage.setItem("makkal_ai_lang", "ta");
      return;
    }
    if (pathname === "/en" || pathname?.startsWith("/en/")) {
      setLanguageState("en");
      localStorage.setItem("makkal_ai_lang", "en");
      return;
    }
    const saved = localStorage.getItem("makkal_ai_lang") as Language;
    if (saved && (saved === "ta" || saved === "en")) {
      setLanguageState(saved);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("makkal_ai_lang", lang);

    if (pathname === "/ta" || pathname === "/en") {
      router.push(`/${lang}`);
    } else if (pathname?.startsWith("/ta/") || pathname?.startsWith("/en/")) {
      const rest = pathname.slice(3);
      router.push(`/${lang}${rest}`);
    }
  };

  const toggleLanguage = () => {
    const nextLang = language === "en" ? "ta" : "en";
    setLanguage(nextLang);
  };

  const t = (key: string): string => {
    if (translations[key]) {
      return translations[key][language] || translations[key]["en"] || key;
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      <div className={language === "ta" ? "tamil-font" : ""}>{children}</div>
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
