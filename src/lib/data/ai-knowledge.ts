import { SuggestedQuestion, ChatMessage } from "@/types/chat";
import { SERVICES_DATA } from "./services";
import { SCHEMES_DATA } from "./schemes";
import {
  buildStrictUnknownRefusal,
  detectQueryLanguage,
  evaluateDomainHeuristics,
  isPromptInjectionAttempt,
} from "@/lib/ai/intent-matcher";

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  {
    id: "sq-1",
    text_ta: "வருமானச் சான்றிதழ் எப்படி பெறுவது?",
    text_en: "How to get an Income Certificate?",
    category: "Certificates",
  },
  {
    id: "sq-2",
    text_ta: "கலைஞர் மகளிர் உரிமைத் திட்டத்திற்கு யார் தகுதியானவர்கள்?",
    text_en: "Who is eligible for Kalaignar Magalir Urimai Thittam?",
    category: "Welfare Schemes",
  },
  {
    id: "sq-3",
    text_ta: "ஆதார் அட்டையில் முகவரி மாற்ற தேவையான ஆவணங்கள் என்ன?",
    text_en: "What documents are needed to update address in Aadhaar?",
    category: "Identity",
  },
  {
    id: "sq-4",
    text_ta: "இலவச உடனடி பான் கார்டு (Instant e-PAN) எப்படி பெறுவது?",
    text_en: "How to get an instant free e-PAN card using Aadhaar?",
    category: "Identity",
  },
  {
    id: "sq-5",
    text_ta: "புதுமைப் பெண் திட்டத்தில் ₹1,000 உதவித்தொகை பெற என்ன செய்ய வேண்டும்?",
    text_en: "How can girl students apply for ₹1,000 monthly under Pudhumai Penn?",
    category: "Education",
  },
  {
    id: "sq-6",
    text_ta: "ஆன்லைனில் பட்டா பெயர் மாற்றம் செய்வது எப்படி?",
    text_en: "How to apply for online Patta transfer in Tamil Nadu?",
    category: "Land Records",
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "init-msg-user",
    role: "user",
    content: "வருமானச் சான்றிதழ் எப்படி பெறுவது?",
    content_ta: "வருமானச் சான்றிதழ் எப்படி பெறுவது?",
    content_en: "How to obtain an Income Certificate in Tamil Nadu?",
    timestamp: "10:30 AM",
  },
  {
    id: "init-msg-bot",
    role: "assistant",
    content: `வருமானச் சான்றிதழ் பெறுவதற்கான நடைமுறைகள் பின்வருமாறு:

1. இணையதளத்தில் விண்ணப்பிக்கலாம் அல்லது அருகிலுள்ள தாலுகா அலுவலகத்தில் விண்ணப்பிக்கலாம்.
2. தேவையான ஆவணங்கள்: ஆதார் அட்டை, முகவரி சான்று, வருமான ஆதாரம்.
3. விண்ணப்பிக்கும் கட்டணம்: ₹60 (ஆன்லைன் / இ-சேவை).`,
    content_ta: `வருமானச் சான்றிதழ் பெறுவதற்கான நடைமுறைகள் பின்வருமாறு:

1. இணையதளத்தில் விண்ணப்பிக்கலாம் அல்லது அருகிலுள்ள தாலுகா அலுவலகத்தில் விண்ணப்பிக்கலாம்.
2. தேவையான ஆவணங்கள்: ஆதார் அட்டை, முகவரி சான்று, வருமான ஆதாரம்.
3. விண்ணப்பிக்கும் கட்டணம்: ₹60 (ஆன்லைன் / இ-சேவை).`,
    content_en: `Procedures to obtain an Income Certificate in Tamil Nadu:

1. Apply online via e-Sevai portal or visit nearest Taluk office.
2. Required Documents: Aadhaar Card, Address Proof, Income Proof.
3. Application Fee: ₹60 (Online / e-Sevai).`,
    timestamp: "10:31 AM",
    verified_date: "16 Apr 2025",
    source_citations: [
      {
        title: "TNeGA e-Sevai Portal",
        url: "https://www.tnesevai.tn.gov.in",
        verified_date: "16 Apr 2025",
        department: "Revenue and Disaster Management Department",
      },
    ],
    suggested_actions: [
      {
        label: "முழு வழிகாட்டியை பார்க்கவும்",
        slug: "income-certificate",
        type: "service_guide",
      },
    ],
  },
];

export function getAIResponse(query: string, language: "ta" | "en" = "ta"): ChatMessage {
  const effectiveLang = detectQueryLanguage(query, language);

  if (isPromptInjectionAttempt(query)) {
    const blockedEn = "I can only assist with verified Tamil Nadu public service procedures, required documents, statutory fees, and welfare scheme eligibility rules.";
    const blockedTa = "தமிழ்நாடு அரசு சேவைகள், தேவையான ஆவணங்கள் மற்றும் நலத்திட்ட தகுதிகள் குறித்த சரிபார்க்கப்பட்ட தகவல்களை மட்டுமே என்னால் வழங்க முடியும்.";
    return {
      id: "err-" + Date.now(),
      role: "assistant",
      content: effectiveLang === "ta" ? blockedTa : blockedEn,
      content_en: blockedEn,
      content_ta: blockedTa,
      timestamp: "Just now",
      source_citations: [],
      suggested_actions: [],
    };
  }

  const heuristic = evaluateDomainHeuristics(query, effectiveLang, SERVICES_DATA, SCHEMES_DATA);
  if (heuristic.specialResponse) {
    return heuristic.specialResponse;
  }

  const lowerQuery = query.toLowerCase();

  // Match Income Certificate specifically (never match generic "சான்றிதழ்" alone)
  if (
    heuristic.slug === "income-certificate" ||
    lowerQuery.includes("வருமான") ||
    /\bincome\b/.test(lowerQuery)
  ) {
    const srv = SERVICES_DATA.find((s) => s.slug === "income-certificate")!;
    return {
      id: "ai-" + Date.now(),
      role: "assistant",
      content:
        effectiveLang === "ta"
          ? `வருமானச் சான்றிதழ் பெறுவதற்கான நடைமுறைகள் பின்வருமாறு:

1. இணையதளத்தில் விண்ணப்பிக்கலாம் (tnesevai.tn.gov.in) அல்லது அருகிலுள்ள இ-சேவை / தாலுகா அலுவலகத்தில் விண்ணப்பிக்கலாம்.
2. தேவையான ஆவணங்கள்: ஆதார் அட்டை, குடும்ப அட்டை (ஸ்மார்ட் கார்டு), சம்பள ரசீது அல்லது வருமான ஆதாரம், புகைப்படம்.
3. விண்ணப்பிக்கும் கட்டணம்: ₹60 (ஆன்லைன் / இ-சேவை மையம்).
4. சான்றிதழ் 7 முதல் 15 வேலை நாட்களுக்குள் தாசில்தாரால் டிஜிட்டல் கையொப்பமிட்டு வழங்கப்படும்.`
          : `Procedures to obtain an Income Certificate in Tamil Nadu:

1. Apply online via the Tamil Nadu e-Sevai portal (tnesevai.tn.gov.in) or visit your nearest local e-Sevai / Taluk office.
2. Required Documents: Aadhaar Card, Smart Family Ration Card, Salary slip or Income self-declaration, and Passport photograph.
3. Application Fee: ₹60 (statutory government fee).
4. Processing Time: Issued with digital signature by the Tahsildar within 7 to 15 working days.`,
      content_ta: `வருமானச் சான்றிதழ் பெறுவதற்கான நடைமுறைகள் பின்வருமாறு:

1. இணையதளத்தில் விண்ணப்பிக்கலாம் அல்லது அருகிலுள்ள தாலுகா அலுவலகத்தில் விண்ணப்பிக்கலாம்.
2. தேவையான ஆவணங்கள்: ஆதார் அட்டை, முகவரி சான்று, வருமான ஆதாரம்.
3. விண்ணப்பிக்கும் கட்டணம்: ₹60 (ஆன்லைன்).`,
      content_en: `Procedures to obtain an Income Certificate in Tamil Nadu:

1. Apply online at tnesevai.tn.gov.in or at the nearest e-Sevai centre.
2. Required documents: Aadhaar, Ration Card, Salary Slip / Income proof.
3. Fee: ₹60 online.`,
      timestamp: "Just now",
      verified_date: srv.verification_date || "16 Apr 2025",
      source_citations: [
        {
          title: "TN e-Sevai Revenue Services (REV-104)",
          url: "https://www.tnesevai.tn.gov.in",
          verified_date: srv.verification_date || "16 Apr 2025",
          department: "Revenue and Disaster Management Department",
        },
      ],
      suggested_actions: [
        {
          label: effectiveLang === "ta" ? "முழு வழிகாட்டியை பார்க்கவும்" : "View Full Guide",
          slug: "income-certificate",
          type: "service_guide",
        },
        {
          label: effectiveLang === "ta" ? "அதிகாரப்பூர்வ e-சேவை தளம்" : "Official e-Sevai Portal",
          url: "https://www.tnesevai.tn.gov.in",
          type: "link",
        },
      ],
    };
  }

  // Safe uncertainty fallback when no verified record matches (ZERO fabricated citations)
  return buildStrictUnknownRefusal(query, effectiveLang);
}
