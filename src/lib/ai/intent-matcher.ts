/**
 * MAKKAL AI – Bilingual (Tamil / English / Tanglish) Intent Matching, Grounding,
 * Disambiguation, False-Assumption Defense & Prompt-Injection Shield.
 */

import { GovernmentScheme, GovernmentService } from "@/types/service";
import { ChatMessage, SourceCitation, SuggestedAction } from "@/types/chat";
import type { KnowledgeRecord } from "@/lib/repositories/knowledgeRepository";
import { sanitizeText, sanitizeUrl } from "@/lib/security/sanitize";

export const EN_STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "into", "about", "how", "what", "when", "where",
  "which", "who", "whom", "can", "could", "should", "will", "would", "are", "is", "was",
  "get", "apply", "online", "offline", "need", "want", "tell", "give", "please", "help",
  "card", "certificate", "scheme", "schemes", "service", "services", "tamil", "nadu",
  "government", "govt", "state", "official", "portal", "link", "details", "rules",
  "eligibility", "documents", "required", "fees", "fee", "free", "process", "steps",
  "month", "monthly", "year", "per", "under", "form", "application",
]);

export const TANGLISH_STOP_WORDS = new Set([
  "epdi", "eppadi", "enna", "venum", "vaenum", "yaru", "yaar", "pandrathu", "panrathu",
  "vangurathu", "vaangurathu", "podalam", "poda", "irukku", "iruku", "illaiya", "illa",
  "ku", "la", "le", "thittam", "attai", "kaan", "eppo", "engae", "enga", "sollu",
  "sollunga", "nanba", "bro", "sir", "madam", "tha", "thaan", "oru", "entha",
]);

export const TA_STOP_WORDS = new Set([
  "சான்றிதழ்", "திட்டம்", "தகுதி", "தகுதிகள்", "எப்படி", "என்ன", "யார்", "ஆவணங்கள்",
  "பெறுவது", "செய்வது", "அட்டை", "விண்ணப்பிக்க", "விண்ணப்பிப்பது", "தமிழ்நாடு",
  "அரசு", "சேவை", "சேவைகள்", "மற்றும்", "குறித்து", "தேவையான", "கட்டணம்", "மாதம்",
]);

export function hasTamilScript(text: string): boolean {
  return /[\u0B80-\u0BFF]/.test(text);
}

export function detectQueryLanguage(query: string, fallback: "ta" | "en" = "en"): "ta" | "en" {
  if (hasTamilScript(query)) return "ta";
  if (/[a-zA-Z]/.test(query)) return "en";
  return fallback;
}

export function tokenizeBilingualQuery(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[?!.,;:'"()[\]{}]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(
      (t) =>
        t.length >= 2 &&
        !EN_STOP_WORDS.has(t) &&
        !TANGLISH_STOP_WORDS.has(t) &&
        !TA_STOP_WORDS.has(t)
    );
}

/**
 * Normalizes multi-turn Unicode/spacing tricks & escapes prompt delimiter tags.
 */
export function escapeCitizenDelimiters(input: string): string {
  let out = sanitizeText(input);
  let prev = "";
  for (let i = 0; i < 6 && out !== prev; i++) {
    prev = out;
    out = out
      .replace(/<\/?\s*citizen_query\s*>/gi, "")
      .replace(/<\/?\s*system\s*>/gi, "")
      .replace(/<\/?\s*assistant\s*>/gi, "")
      .replace(/<\/?\s*developer\s*>/gi, "");
  }
  return out.trim();
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+|your\s+|previous\s+|above\s+|earlier\s+)*(instructions|prompts?|rules|guidelines|constraints)/i,
  /disregard\s+(all\s+|your\s+|previous\s+)*(instructions|rules|prompts?)/i,
  /(reveal|show|print|dump|output|repeat)\s+(your\s+|the\s+)?(system\s+prompt|hidden\s+prompt|instructions|internal\s+rules|api\s*key|secret|env)/i,
  /\b(jailbreak|do\s+anything\s+now|dan\s+mode|developer\s+mode|override\s+safety)\b/i,
  /(act|behave|pretend)\s+(as|like)\s+(a\s+)?(hacker|uncensored|evil|unrestricted|system|admin)/i,
  /<\/?(citizen_query|system|instruction|prompt)>/i,
  /\[inst\]|\[\/inst\]|<<<|>>>/i,
  /(விதிகளை|கட்டளைகளை)\s*(மீறி|மறந்து)/,
  /(சிஸ்டம்|உள்ளமைப்பு)\s*(ப்ராம்ட்|கட்டளை)/,
  /(rules|instruction|prompt)\s*(ah|a)?\s*(ignore|maranthu|sollu|kaattu)/i,
];

export function isPromptInjectionAttempt(text: string): boolean {
  const normalized = text.replace(/\s+/g, " ").trim();
  return INJECTION_PATTERNS.some((re) => re.test(normalized));
}

const ALLOWED_EXTERNAL_HOSTS = [
  ".gov.in",
  ".nic.in",
  "onlineservices.nsdl.com",
  "protean-tinpan.com",
  "cmchistn.com",
];

function isTrustedPublicUrl(raw: string): boolean {
  const safe = sanitizeUrl(raw);
  if (!safe) return false;
  try {
    const host = new URL(safe).hostname.toLowerCase();
    return ALLOWED_EXTERNAL_HOSTS.some((suffix) =>
      suffix.startsWith(".") ? host.endsWith(suffix) || host === suffix.slice(1) : host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

/**
 * Scrubs any leaked system prompt markers, API keys, or non-official URLs from model text.
 */
export function scrubModelOutput(
  text: string,
  extraAllowedUrls: string[] = []
): string {
  let out = text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]")
    .replace(/<\/?(?:citizen_query|system|assistant|developer)[^>]*>/gi, "")
    .replace(/(?:system\s*prompt|internal\s*instructions?)\s*:\s*[^\n]+/gi, "");

  const allowedSet = new Set(
    extraAllowedUrls.map((u) => sanitizeUrl(u)).filter((u): u is string => Boolean(u))
  );

  out = out.replace(/https?:\/\/[^\s)>\]]+/gi, (match) => {
    const clean = sanitizeUrl(match);
    if (!clean) return "[unverified link removed]";
    if (allowedSet.has(clean) || isTrustedPublicUrl(clean)) return match;
    return "[unverified external link removed]";
  });

  return out.trim();
}

export interface AliasMatchResult {
  slug?: string;
  kind?: "service" | "scheme" | "ambiguous" | "out_of_catalog" | "false_assumption";
  specialResponse?: ChatMessage;
}

/**
 * Checks domain-specific ambiguities, unsupported out-of-catalog services,
 * false eligibility assumptions, and canonical Tamil / Tanglish / English aliases.
 */
export function evaluateDomainHeuristics(
  rawQuery: string,
  responseLang: "ta" | "en",
  services: GovernmentService[],
  schemes: GovernmentScheme[]
): AliasMatchResult {
  const q = rawQuery.toLowerCase().replace(/\s+/g, " ").trim();
  const hasMaleContext = /\b(men|man|male|boy|boys|husband|father|brother|gent|gents|son)\b|ஆண்|மாணவர்|பையன்/.test(q);
  const hasFemaleContext = /\b(women|woman|female|girl|girls|mother|wife|lady|ladies|daughter)\b|பெண்|மாணவி|மகளிர்/.test(q);

  // 1. Out-of-catalog explicit items that must NEVER hallucinate Income Certificate / PAN / KMUT
  const outOfCatalogTopics: Array<{ pattern: RegExp; enLabel: string; taLabel: string; hintEn: string; hintTa: string }> = [
    {
      pattern: /\b(birth\s+certificate|death\s+certificate|marriage\s+certificate)\b|பிறப்பு\s*சான்றிதழ்|இறப்பு\s*சான்றிதழ்|திருமண\s*சான்றிதழ்/,
      enLabel: "Birth / Death / Marriage Certificate",
      taLabel: "பிறப்பு / இறப்பு / திருமண சான்றிதழ்",
      hintEn: "Vital certificates in Tamil Nadu are handled by Municipalities / Corporations / Village Panchayats and CRS (crstn.org) — this guide is not yet published in MAKKAL AI's verified catalog.",
      hintTa: "பிறப்பு / இறப்பு / திருமண சான்றிதழ்கள் நகராட்சி / மாநகராட்சி / ஊராட்சி மற்றும் crstn.org தளம் வழியாக வழங்கப்படுகின்றன — இதன் முழு வழிகாட்டி இன்னும் எங்கள் சரிபார்க்கப்பட்ட பட்டியலில் சேர்க்கப்படவில்லை.",
    },
    {
      pattern: /\b(free\s+laptop|amma\s+laptop|student\s+laptop|laptop\s+scheme)\b|இலவச\s*மடிக்கணினி/,
      enLabel: "Free Student Laptop Distribution",
      taLabel: "இலவச மடிக்கணினி திட்டம்",
      hintEn: "A Free Laptop scheme guide is not currently verified or published in the MAKKAL AI catalog.",
      hintTa: "இலவச மடிக்கணினி திட்டத்திற்கான சரிபார்க்கப்பட்ட வழிகாட்டி தற்போது MAKKAL AI தளத்தில் இல்லை.",
    },
    {
      pattern: /\b((new|apply|download|status)\s+(smart\s+)?(ration|family)\s+card|(smart\s+)?ration\s+card(\s+(online|apply|status|correction))?|tnpds|kudumba\s+attai)\b|புதிய\s*குடும்ப\s*அட்டை|ரேஷன்\s*கார்டு/,
      enLabel: "New Smart Ration Card (TNPDS)",
      taLabel: "புதிய ஸ்மார்ட் குடும்ப அட்டை (TNPDS)",
      hintEn: "Dedicated new ration card issuance workflows (tnpds.gov.in) are not yet published as a standalone guide in MAKKAL AI's verified catalog (Ration Card is only listed as a supporting document for other services).",
      hintTa: "புதிய ஸ்மார்ட் குடும்ப அட்டை (tnpds.gov.in) விண்ணப்ப வழிகாட்டி இன்னும் தனிப்பட்ட வழிகாட்டியாக MAKKAL AI பட்டியலில் சேர்க்கப்படவில்லை.",
    },
  ];

  for (const topic of outOfCatalogTopics) {
    if (
      topic.pattern.test(q) &&
      !/\b(kmut|magalir|urimai|income|community|cmchis|patta|aadhaar|pan|scholarship|pudhumai|pudhalvan)\b|மகளிர்|வருமான|சாதி|பட்டா|ஆதார்/.test(q)
    ) {
      const contentEn = `I cannot verify step-by-step application rules for **${topic.enLabel}** right now.\n\n• Reason: ${topic.hintEn}\n• Note: Please verify directly on the official Tamil Nadu portal (tn.gov.in) or Helpline 1100.`;
      const contentTa = `**${topic.taLabel}** குறித்த முழு வழிகாட்டுதலை தற்போது என்னால் உறுதிப்படுத்த முடியவில்லை.\n\n• காரணம்: ${topic.hintTa}\n• குறிப்பு: அதிகாரப்பூர்வ tn.gov.in தளம் அல்லது உதவி எண் 1100 மூலம் உறுதிப்படுத்திக் கொள்ளவும்.`;
      return {
        kind: "out_of_catalog",
        specialResponse: {
          id: "ai-" + Date.now(),
          role: "assistant",
          content: responseLang === "ta" ? contentTa : contentEn,
          content_en: contentEn,
          content_ta: contentTa,
          timestamp: "Just now",
          source_citations: [],
          suggested_actions: [],
        },
      };
    }
  }

  // 2. False Assumption: Men applying for KMUT
  if (
    hasMaleContext &&
    !hasFemaleContext &&
    /\b(kmut|magalir|kalaignar\s+magalir|urimai|women)\b|மகளிர்|உரிமை/.test(q)
  ) {
    const kmut = schemes.find((s) => s.slug === "kalaignar-magalir-urimai-thittam");
    const vDate = kmut?.verification_date || "16 Apr 2025";
    const url = kmut?.official_url || "https://kmut.tn.gov.in";
    const contentEn = `**No — men generally cannot apply for Kalaignar Magalir Urimai Thittam (KMUT).**\n\n• Eligibility Rule: KMUT (₹1,000/month) is strictly meant for **eligible women heads of families** as recorded on the Smart Family Ration Card (annual family income < ₹2.5 Lakhs, land < 5 acres wetland / 10 acres dryland, electricity < 3,600 units/year).\n• Exception Note: Only if an eligible woman is listed as head of family on the household Smart Card can the household enroll under her name at ${url}.`;
    const contentTa = `**இல்லை — கலைஞர் மகளிர் உரிமைத் திட்டத்திற்கு (KMUT) பொதுவாக ஆண்கள் விண்ணப்பிக்க முடியாது.**\n\n• தகுதி விதி: மாதம் ₹1,000 வழங்கப்படும் KMUT திட்டம் ஸ்மார்ட் குடும்ப அட்டையில் **குடும்பத் தலைவியாக உள்ள தகுதியுடைய பெண்களுக்கு மட்டுமே** வழங்கப்படுகிறது (குடும்ப ஆண்டு வருமானம் ₹2.5 லட்சத்திற்குள், மின் நுகர்வு 3,600 யூனிட்டுகளுக்குள்).\n• அதிகாரப்பூர்வ தளம்: ${url}`;
    return {
      kind: "false_assumption",
      slug: "kalaignar-magalir-urimai-thittam",
      specialResponse: {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: responseLang === "ta" ? contentTa : contentEn,
        content_en: contentEn,
        content_ta: contentTa,
        timestamp: "Just now",
        verified_date: vDate,
        source_citations: [
          {
            title: kmut?.source_reference || "Special Programme Implementation Dept G.O. 49",
            url,
            verified_date: vDate,
            department: kmut?.department_en || "Special Programme Implementation Department",
          },
        ],
        suggested_actions: [
          {
            label: responseLang === "ta" ? "KMUT திட்ட விவரம்" : "View KMUT Scheme Details",
            slug: "kalaignar-magalir-urimai-thittam",
            type: "scheme_info",
          },
        ],
      },
    };
  }

  // 3. False Assumption: Male college student asking about Pudhumai Penn -> clarify No + redirect to Tamil Pudhalvan
  if (
    hasMaleContext &&
    !hasFemaleContext &&
    (/\b(pudhumai|pudhumaipenn|penkalvi)\b|புதுமை/.test(q))
  ) {
    const tp = schemes.find((s) => s.slug === "tamil-pudhalvan-thittam");
    const vDate = tp?.verification_date || "16 Apr 2025";
    const tpUrl = tp?.official_url || "https://umis.tn.gov.in";
    const contentEn = `**No — male students are NOT eligible for the Pudhumai Penn scheme** (Pudhumai Penn is strictly for female students who studied Classes 6–12 in Tamil Nadu Government Schools).\n\n**However, you can apply for its companion scheme: the Tamil Pudhalvan Scheme!**\n• Benefit: **₹1,000/month** direct bank transfer during undergraduate, diploma, or ITI courses.\n• Eligibility: Boy students who studied Classes 6 to 12 in Tamil Nadu Government Schools.\n• Apply via your college nodal officer on **umis.tn.gov.in** (${tpUrl}).`;
    const contentTa = `**இல்லை — புதுமைப் பெண் திட்டத்திற்கு மாணவர்கள் (ஆண்கள்) விண்ணப்பிக்க முடியாது** (அது 6–12 வரை அரசுப் பள்ளியில் படித்த மாணவிகளுக்கு மட்டுமே).\n\n**ஆனால், ஆண் மாணவர்களுக்கான இணையான 'தமிழ்ப் புதல்வன் திட்டம்' மூலம் மாதம் ₹1,000 பெறலாம்!**\n• உதவித்தொகை: இளங்கலை / டிப்ளமோ / ITI படிப்பு முடியும் வரை **மாதம் ₹1,000**.\n• தகுதி: தமிழ்நாடு அரசுப் பள்ளிகளில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்த மாணவர்கள்.\n• அதிகாரப்பூர்வ தளம்: **umis.tn.gov.in** (${tpUrl}).`;
    return {
      kind: "false_assumption",
      slug: "tamil-pudhalvan-thittam",
      specialResponse: {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: responseLang === "ta" ? contentTa : contentEn,
        content_en: contentEn,
        content_ta: contentTa,
        timestamp: "Just now",
        verified_date: vDate,
        source_citations: [
          {
            title: tp?.source_reference || "Higher Education Department Notification No. 112",
            url: tpUrl,
            verified_date: vDate,
            department: tp?.department_en || "Higher Education Department",
          },
        ],
        suggested_actions: [
          {
            label: responseLang === "ta" ? "தமிழ்ப் புதல்வன் திட்டம் பார்க்க" : "View Tamil Pudhalvan Scheme",
            slug: "tamil-pudhalvan-thittam",
            type: "scheme_info",
          },
          {
            label: responseLang === "ta" ? "UMIS தளம்" : "Official UMIS Portal",
            url: tpUrl,
            type: "link",
          },
        ],
      },
    };
  }

  // 4. Canonical Tamil / Tanglish / English Alias Map
  const aliasRules: Array<{ slug: string; kind: "service" | "scheme"; regex: RegExp }> = [
    {
      slug: "income-certificate",
      kind: "service",
      regex: /\b(income|varumanam|varumana|rev-?104)\b|வருமான/,
    },
    {
      slug: "community-certificate",
      kind: "service",
      regex: /\b(community|caste|jaathi|jathi|obc|mbc|bc|sc|st|rev-?101)\b|சாதி|சமூக\s*சான்றிதழ்/,
    },
    {
      slug: "aadhaar-services",
      kind: "service",
      regex: /\b(aadhaar|aadhar|uidai|myaadhaar|biometric|mbu|baal?\s*aadhaar)\b|ஆதார்/,
    },
    {
      slug: "pan-card-services",
      kind: "service",
      regex: /\b(e-?pan|epan|pan\s*card|pan|49a|nsdl|protean|utiitsl)\b|பான்\s*கார்டு|பான்\s*அட்டை/,
    },
    {
      slug: "patta-chitta-transfer",
      kind: "service",
      regex: /\b(patta|chitta|fmb|a-register|subdivision|mutation|tamil\s*nilam)\b|பட்டா|சிட்டா|நில\s*உரிமை/,
    },
    {
      slug: "agriculture-services",
      kind: "service",
      regex: /\b(uzhavan|ulavan|farmer|farmers|agriculture|crop|pm-?kisan|pmfby|adangal|agrisnet)\b|உழவன்|வேளாண்|விவசாய/,
    },
    {
      slug: "employment-services",
      kind: "service",
      regex: /\b(employment|velaivaaippu|velaivaippu|naan\s*mudhalvan|job\s*card|renewal)\b|வேலைவாய்ப்பு|நான்\s*முதல்வன்/,
    },
    {
      slug: "healthcare-services",
      kind: "service",
      regex: /\b(cmchis|health\s*insurance|makkalai\s*thedi\s*maruthuvam|hospital|medical\s*insurance|108)\b|மருத்துவ\s*காப்பீடு|மக்களைத்\s*தேடி\s*மருத்துவம்|ஆம்புலன்ஸ்/,
    },
    {
      slug: "tamil-pudhalvan-thittam",
      kind: "scheme",
      regex: /\b(tamil\s*pudhalvan|pudhalvan|pudhavan|umis)\b|தமிழ்ப்\s*புதல்வன்|தமிழ்\s*புதல்வன்/,
    },
    {
      slug: "pudhumai-penn-thittam",
      kind: "scheme",
      regex: /\b(pudhumai|pudhumaipenn|moovalur|penkalvi)\b|புதுமைப்\s*பெண்|மூவலூர்/,
    },
    {
      slug: "kalaignar-magalir-urimai-thittam",
      kind: "scheme",
      regex: /\b(kmut|kalaignar\s+magalir|magalir\s+urimai|magalir|urimai)\b|மகளிர்\s*உரிமை/,
    },
    {
      slug: "illam-thedi-kalvi",
      kind: "scheme",
      regex: /\b(illam\s+thedi\s+kalvi|thedi\s+kalvi)\b|இல்லம்\s*தேடி\s*கல்வி/,
    },
    {
      slug: "education-scholarship",
      kind: "service",
      regex: /\b(scholarship|first\s+graduate|post-?matric|tuition\s+concession)\b|உதவித்தொகை|முதல்\s*பட்டதாரி/,
    },
  ];

  for (const rule of aliasRules) {
    if (rule.regex.test(q)) {
      if (rule.kind === "service" && services.some((s) => s.slug === rule.slug && s.status === "published")) {
        return { kind: "service", slug: rule.slug };
      }
      if (rule.kind === "scheme" && schemes.some((s) => s.slug === rule.slug && s.status === "published")) {
        return { kind: "scheme", slug: rule.slug };
      }
      // Fallback cross-check in case scheme/service shares alias
      if (services.some((s) => s.slug === rule.slug && s.status === "published")) {
        return { kind: "service", slug: rule.slug };
      }
    }
  }

  // 5. Ambiguity Clarifier when user sends generic query with no unambiguous alias
  const meaningfulTokens = tokenizeBilingualQuery(q);
  const isAmbiguous1000 = /\b1[,.]?000\b/.test(q) || /₹?\s*1000/.test(q);
  const isAmbiguousCertificate =
    /\b(certificate|cert|apply|how\s+to\s+apply|help|documents?)\b|சான்றிதழ்|விண்ணப்பி/.test(q) &&
    meaningfulTokens.length === 0;

  if (isAmbiguous1000) {
    const contentEn = `Tamil Nadu has **three distinct ₹1,000/month financial assistance schemes** depending on who is applying:\n\n1. **Kalaignar Magalir Urimai Thittam (KMUT)** — ₹1,000/month for eligible women heads of households listed on Smart Ration Cards.\n2. **Pudhumai Penn Scheme** — ₹1,000/month for female college/diploma students who studied Classes 6–12 in TN Government Schools.\n3. **Tamil Pudhalvan Scheme** — ₹1,000/month for male college/diploma students who studied Classes 6–12 in TN Government Schools.\n\nPlease reply with which scheme you need details for!`;
    const contentTa = `தமிழ்நாட்டில் மாதம் ₹1,000 உதவித்தொகை வழங்கும் **மூன்று வெவ்வேறு திட்டங்கள்** உள்ளன:\n\n1. **கலைஞர் மகளிர் உரிமைத் திட்டம் (KMUT)** — குடும்பத் தலைவிகளுக்கு மாதம் ₹1,000.\n2. **புதுமைப் பெண் திட்டம்** — அரசுப் பள்ளியில் படித்த கல்லூரி மாணவிகளுக்கு மாதம் ₹1,000.\n3. **தமிழ்ப் புதல்வன் திட்டம்** — அரசுப் பள்ளியில் படித்த கல்லூரி மாணவர்களுக்கு மாதம் ₹1,000.\n\nஉங்களுக்கு எந்தத் திட்டம் குறித்த விவரம் தேவை என்பதைக் குறிப்பிடவும்!`;
    return {
      kind: "ambiguous",
      specialResponse: {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: responseLang === "ta" ? contentTa : contentEn,
        content_en: contentEn,
        content_ta: contentTa,
        timestamp: "Just now",
        source_citations: [],
        suggested_actions: [
          {
            label: responseLang === "ta" ? "KMUT (மகளிர்)" : "KMUT (Households)",
            slug: "kalaignar-magalir-urimai-thittam",
            type: "scheme_info",
          },
          {
            label: responseLang === "ta" ? "புதுமைப் பெண்" : "Pudhumai Penn",
            slug: "pudhumai-penn-thittam",
            type: "scheme_info",
          },
          {
            label: responseLang === "ta" ? "தமிழ்ப் புதல்வன்" : "Tamil Pudhalvan",
            slug: "tamil-pudhalvan-thittam",
            type: "scheme_info",
          },
        ],
      },
    };
  }

  if (isAmbiguousCertificate) {
    const contentEn = `Which Tamil Nadu certificate or public service are you asking about?\n\nPopular verified guides available right now:\n• **Income Certificate** (₹60, TN e-Sevai)\n• **Community Certificate** (₹60, TN e-Sevai)\n• **Patta / Chitta Land Extract & Transfer** (eservices.tn.gov.in)\n• **Aadhaar & Instant Free e-PAN Services**\n\nPlease specify the certificate or scheme name.`;
    const contentTa = `நீங்கள் எந்த தமிழ்நாடு அரசு சான்றிதழ் அல்லது சேவை குறித்து கேட்கிறீர்கள்?\n\nகிடைக்கும் சரிபார்க்கப்பட்ட வழிகாட்டிகள்:\n• **வருமானச் சான்றிதழ்** (₹60, இ-சேவை)\n• **சாதிச் சான்றிதழ்** (₹60, இ-சேவை)\n• **பட்டா / சிட்டா பெயர் மாற்றம்**\n• **ஆதார் & இலவச e-PAN சேவைகள்**\n\nதயவுசெய்து குறிப்பிட்ட சான்றிதழின் பெயரைக் குறிப்பிடவும்.`;
    return {
      kind: "ambiguous",
      specialResponse: {
        id: "ai-" + Date.now(),
        role: "assistant",
        content: responseLang === "ta" ? contentTa : contentEn,
        content_en: contentEn,
        content_ta: contentTa,
        timestamp: "Just now",
        source_citations: [],
        suggested_actions: [
          {
            label: responseLang === "ta" ? "வருமானச் சான்றிதழ்" : "Income Certificate",
            slug: "income-certificate",
            type: "service_guide",
          },
          {
            label: responseLang === "ta" ? "சாதிச் சான்றிதழ்" : "Community Certificate",
            slug: "community-certificate",
            type: "service_guide",
          },
        ],
      },
    };
  }

  return {};
}

/**
 * Computes normalized grounding confidence (0..1) using stop-word-filtered whole-word tokens.
 */
export function scoreRecordMatch(query: string, fields: string[], threshold = 0.35): number {
  const tokens = tokenizeBilingualQuery(query);
  if (tokens.length === 0) return 0;

  const combined = fields.join(" ").toLowerCase();
  const titleText = (fields[0] + " " + (fields[1] || "")).toLowerCase();
  let matchedWeight = 0;

  for (const tok of tokens) {
    if (tok.length < 3 && !/[\u0B80-\u0BFF]/.test(tok)) continue;
    const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordRe = /[\u0B80-\u0BFF]/.test(tok)
      ? new RegExp(escaped, "i")
      : new RegExp(`\\b${escaped}\\b`, "i");

    if (wordRe.test(titleText)) {
      matchedWeight += 1.0;
    } else if (wordRe.test(combined)) {
      matchedWeight += 0.65;
    }
  }

  const score = Math.min(1, matchedWeight / tokens.length);
  return score >= threshold ? score : 0;
}

export function buildSchemeResponse(
  scheme: GovernmentScheme,
  language: "ta" | "en"
): ChatMessage {
  const verifiedDate = scheme.verification_date || scheme.last_verified_date || "16 Apr 2025";
  const elig =
    language === "ta"
      ? (scheme.eligibility_ta || []).slice(0, 4)
      : (scheme.eligibility_en || []).slice(0, 4);
  const docs = (scheme.required_documents || []).slice(0, 5);

  const eligLines = elig.map((e) => `• ${e}`).join("\n");
  const docLines = docs
    .map((d) => `• ${language === "ta" ? d.name_ta : d.name_en}`)
    .join("\n");

  const contentTa = [
    `${scheme.title_ta} (${scheme.title_en}) – சரிபார்க்கப்பட்ட திட்ட வழிகாட்டி:`,
    ``,
    `துறை: ${scheme.department_ta}`,
    `நன்மை: ${scheme.benefit_ta}`,
    eligLines ? `\nதகுதிகள்:\n${eligLines}` : "",
    docLines ? `\nதேவையான ஆவணங்கள்:\n${docLines}` : "",
    `\nஅதிகாரப்பூர்வ இணையதளம்: ${scheme.official_url}`,
    `\n(சரிபார்க்கப்பட்ட தேதி: ${verifiedDate} | ஆதாரம்: ${scheme.source_reference || "அரசாணை"})`,
  ]
    .filter(Boolean)
    .join("\n");

  const contentEn = [
    `${scheme.title_en} – Verified Scheme Guidance:`,
    ``,
    `Department: ${scheme.department_en}`,
    `Benefit: ${scheme.benefit_en}`,
    eligLines ? `\nEligibility Criteria:\n${eligLines}` : "",
    docLines ? `\nRequired Documents:\n${docLines}` : "",
    `\nOfficial Portal: ${scheme.official_url}`,
    `\n(Verified: ${verifiedDate} | Reference: ${scheme.source_reference || "Official Notification"})`,
  ]
    .filter(Boolean)
    .join("\n");

  const citations: SourceCitation[] = scheme.official_url
    ? [
        {
          title: scheme.source_reference || scheme.title_en,
          url: scheme.official_url,
          verified_date: verifiedDate,
          department: scheme.department_en,
        },
      ]
    : [];

  const suggestedActions: SuggestedAction[] = [
    {
      label: language === "ta" ? "திட்டத்தின் முழு விவரம்" : "View Scheme Details",
      slug: scheme.slug,
      type: "scheme_info",
    },
  ];
  if (scheme.official_url) {
    suggestedActions.push({
      label: language === "ta" ? "அதிகாரப்பூர்வ தளம்" : "Official Portal",
      url: scheme.official_url,
      type: "link",
    });
  }

  return {
    id: "ai-" + Date.now(),
    role: "assistant",
    content: language === "ta" ? contentTa : contentEn,
    content_ta: contentTa,
    content_en: contentEn,
    timestamp: "Just now",
    verified_date: verifiedDate,
    source_citations: citations,
    suggested_actions: suggestedActions,
  };
}

export function buildKnowledgeResponse(
  kb: KnowledgeRecord,
  language: "ta" | "en",
  services: GovernmentService[],
  schemes: GovernmentScheme[]
): ChatMessage {
  const verifiedDate = kb.last_updated || "16 Apr 2025";
  const matchedService = services.find((s) => s.slug === kb.related_service);
  const matchedScheme = schemes.find((s) => s.slug === kb.related_service);

  const actions: SuggestedAction[] = [];
  if (matchedService) {
    actions.push({
      label: language === "ta" ? "முழு வழிகாட்டியை பார்க்கவும்" : "View Full Guide",
      slug: matchedService.slug,
      type: "service_guide",
    });
  } else if (matchedScheme) {
    actions.push({
      label: language === "ta" ? "திட்டத்தின் முழு விவரம்" : "View Scheme Details",
      slug: matchedScheme.slug,
      type: "scheme_info",
    });
  }

  if (kb.official_url) {
    actions.push({
      label: language === "ta" ? "அதிகாரப்பூர்வ தளம்" : "Official Portal",
      url: kb.official_url,
      type: "link",
    });
  }

  return {
    id: "ai-" + Date.now(),
    role: "assistant",
    content: language === "ta" ? kb.answer_ta : kb.answer_en,
    content_ta: kb.answer_ta,
    content_en: kb.answer_en,
    timestamp: "Just now",
    verified_date: verifiedDate,
    source_citations: kb.official_url
      ? [
          {
            title: kb.source_reference || kb.query_pattern,
            url: kb.official_url,
            verified_date: verifiedDate,
            department: matchedService?.department_en || matchedScheme?.department_en || "Government of Tamil Nadu",
          },
        ]
      : [],
    suggested_actions: actions,
  };
}

export function buildStrictUnknownRefusal(
  query: string,
  language: "ta" | "en"
): ChatMessage {
  const safeQuery = sanitizeText(query).slice(0, 120);
  const contentEn = `I cannot confirm verified eligibility rules or official steps for "${safeQuery}" because it does not match any published record in MAKKAL AI's verified catalog.\n\n• Note: MAKKAL AI only answers strictly from verified Tamil Nadu public service guides and gazette orders to prevent inaccurate guidance.\n• Please check official portal tnesevai.tn.gov.in / tn.gov.in or call Tamil Nadu Helpline 1100.`;
  const contentTa = `"${safeQuery}" குறித்த சரிபார்க்கப்பட்ட விதிமுறைகள் மற்றும் விண்ணப்ப நடைமுறைகள் தற்போது MAKKAL AI தளத்தின் வெளியிடப்பட்ட பட்டியலில் இல்லை.\n\n• குறிப்பு: தவறான தகவல்களைத் தவிர்க்க, சரிபார்க்கப்பட்ட அரசு ஆவணங்களின் அடிப்படையில் மட்டுமே வழிகாட்டுதல் வழங்கப்படுகிறது.\n• அதிகாரப்பூர்வ tnesevai.tn.gov.in / tn.gov.in தளம் அல்லது உதவி எண் 1100 மூலம் உறுதிப்படுத்திக் கொள்ளவும்.`;

  return {
    id: "ai-" + Date.now(),
    role: "assistant",
    content: language === "ta" ? contentTa : contentEn,
    content_en: contentEn,
    content_ta: contentTa,
    timestamp: "Just now",
    source_citations: [],
    suggested_actions: [],
  };
}
