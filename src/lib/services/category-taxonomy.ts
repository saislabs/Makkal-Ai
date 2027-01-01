import type { GovernmentService, ServiceCategory } from "@/types/service";

export interface CoreCategoryDefinition {
  id: string;
  matchIds: string[];
  matchKeywords: string[];
  num: string;
  title_en: string;
  title_ta: string;
  href: string;
  fallbackBullets_en: Array<{ label: string; href: string }>;
  fallbackBullets_ta: Array<{ label: string; href: string }>;
}

/** Tool-guide labels from seed CATEGORIES that are NOT public Service Categories */
export const NON_SERVICE_CATEGORY_IDS = new Set([
  "eligibility",
  "eligibility-guidance",
  "checklist",
  "document-checklist",
  "step-by-step",
  "step-by-step-guide",
  "assistant",
  "ai-assistant",
]);

export const CORE_SERVICE_CATEGORIES: CoreCategoryDefinition[] = [
  {
    id: "services",
    matchIds: ["services", "certificates", "government-services", "cat-services"],
    matchKeywords: ["income-certificate", "community-certificate", "patta", "chitta", "nativity", "birth-certificate", "revenue"],
    num: "01",
    title_en: "Government Services",
    title_ta: "அரசு சேவைகள்",
    href: "/services?category=services",
    fallbackBullets_en: [
      { label: "Community Certificate", href: "/services?category=services" },
      { label: "Income Certificate", href: "/services?category=services" },
      { label: "Patta & Chitta Extract", href: "/services?category=services" },
    ],
    fallbackBullets_ta: [
      { label: "சாதி சான்றிதழ்", href: "/services?category=services" },
      { label: "வருமானச் சான்றிதழ்", href: "/services?category=services" },
      { label: "பட்டா & சிட்டா", href: "/services?category=services" },
    ],
  },
  {
    id: "employment",
    matchIds: ["employment", "career", "jobs", "cat-employment"],
    matchKeywords: ["employment", "naan mudhalvan", "velaivaaippu", "tnpsc", "career"],
    num: "02",
    title_en: "Employment & Career",
    title_ta: "வேலைவாய்ப்பு",
    href: "/services?category=employment",
    fallbackBullets_en: [
      { label: "TN Employment Portal", href: "/services?category=employment" },
      { label: "Naan Mudhalvan Skills", href: "/services?category=employment" },
      { label: "Career Guidance", href: "/assistant" },
    ],
    fallbackBullets_ta: [
      { label: "வேலைவாய்ப்பு பதிவு", href: "/services?category=employment" },
      { label: "நான் முதல்வன் திறன் பயிற்சி", href: "/services?category=employment" },
      { label: "வேலை வழிகாட்டுதல்", href: "/assistant" },
    ],
  },
  {
    id: "education",
    matchIds: ["education", "scholarship", "scholarships", "cat-education"],
    matchKeywords: ["education", "scholarship", "tamil-pudhalvan", "tamil pudhalvan", "illam-thedi-kalvi", "illam thedi kalvi", "emis", "college"],
    num: "03",
    title_en: "Education Services",
    title_ta: "கல்வி சேவைகள்",
    href: "/services?category=education",
    fallbackBullets_en: [
      { label: "College Scholarships", href: "/services?category=education" },
      { label: "Tamil Pudhalvan Scheme", href: "/services?category=education" },
      { label: "Illam Thedi Kalvi", href: "/services?category=education" },
    ],
    fallbackBullets_ta: [
      { label: "கல்லூரி உதவித்தொகை", href: "/services?category=education" },
      { label: "தமிழ்ப் புதல்வன் திட்டம்", href: "/services?category=education" },
      { label: "இல்லம் தேடி கல்வி", href: "/services?category=education" },
    ],
  },
  {
    id: "schemes",
    matchIds: ["schemes", "welfare", "welfare-schemes", "government-schemes", "cat-schemes"],
    matchKeywords: ["magalir", "urimai", "pudhumai-penn", "pudhumai penn", "thittam"],
    num: "04",
    title_en: "Welfare Schemes",
    title_ta: "நலத்திட்டங்கள்",
    href: "/services?category=schemes",
    fallbackBullets_en: [
      { label: "Magalir Urimai Thittam", href: "/schemes" },
      { label: "Pudhumai Penn", href: "/schemes" },
      { label: "Tamil Pudhalvan", href: "/schemes" },
    ],
    fallbackBullets_ta: [
      { label: "கலைஞர் மகளிர் உரிமைத் திட்டம்", href: "/schemes" },
      { label: "புதுமைப் பெண் திட்டம்", href: "/schemes" },
      { label: "தமிழ் புதல்வன் திட்டம்", href: "/schemes" },
    ],
  },
  {
    id: "healthcare",
    matchIds: ["healthcare", "health", "medical", "cat-health"],
    matchKeywords: ["healthcare", "cmchis", "hospital", "health card"],
    num: "05",
    title_en: "Healthcare Information",
    title_ta: "சுகாதார தகவல்கள்",
    href: "/services?category=healthcare",
    fallbackBullets_en: [
      { label: "CMCHIS Health Card", href: "/services?category=healthcare" },
      { label: "Empanelled Hospitals", href: "/services?category=healthcare" },
      { label: "Cashless Treatment", href: "/services?category=healthcare" },
    ],
    fallbackBullets_ta: [
      { label: "முதலமைச்சர் மருத்துவக் காப்பீடு", href: "/services?category=healthcare" },
      { label: "இணைக்கப்பட்ட மருத்துவமனைகள்", href: "/services?category=healthcare" },
      { label: "கட்டணமில்லா சிகிச்சை", href: "/services?category=healthcare" },
    ],
  },
  {
    id: "agriculture",
    matchIds: ["agriculture", "farming", "farmer", "cat-agriculture"],
    matchKeywords: ["agriculture", "uzhavan", "farmer", "kisan", "crop"],
    num: "06",
    title_en: "Agriculture Services",
    title_ta: "வேளாண்மை சேவைகள்",
    href: "/services?category=agriculture",
    fallbackBullets_en: [
      { label: "Uzhavan App Services", href: "/services?category=agriculture" },
      { label: "Farmer Subsidies", href: "/services?category=agriculture" },
      { label: "Farm Equipment Rental", href: "/services?category=agriculture" },
    ],
    fallbackBullets_ta: [
      { label: "உழவன் செயலி சேவைகள்", href: "/services?category=agriculture" },
      { label: "விவசாய மானியங்கள்", href: "/services?category=agriculture" },
      { label: "வேளாண் இயந்திர வாடகை", href: "/services?category=agriculture" },
    ],
  },
  {
    id: "business",
    matchIds: ["business", "msme", "trade", "cat-business"],
    matchKeywords: ["pan-card", "pan card", "msme", "udyam", "gst", "trade license"],
    num: "07",
    title_en: "Business & MSME",
    title_ta: "தொழில் முனைவோர்",
    href: "/services?category=business",
    fallbackBullets_en: [
      { label: "PAN & e-PAN Instant", href: "/services?category=business" },
      { label: "MSME Udyam Guide", href: "/services?category=business" },
      { label: "CSC Partner Portal", href: "/csc/login" },
    ],
    fallbackBullets_ta: [
      { label: "பான் கார்டு வழிகாட்டி", href: "/services?category=business" },
      { label: "MSME தொழில் பதிவு", href: "/services?category=business" },
      { label: "CSC மையம் போர்டல்", href: "/csc/login" },
    ],
  },
  {
    id: "utility",
    matchIds: ["utility", "digital-docs", "documents", "identity", "cat-utility"],
    matchKeywords: ["aadhaar", "smart card", "voter", "passport", "driving licence", "encumbrance"],
    num: "08",
    title_en: "Utility & Digital Docs",
    title_ta: "டிஜிட்டல் சேவைகள்",
    href: "/services?category=utility",
    fallbackBullets_en: [
      { label: "Aadhaar Update Guide", href: "/services?category=utility" },
      { label: "Smart Card & Voter ID", href: "/services?category=utility" },
      { label: "Document Checklists", href: "/documents" },
    ],
    fallbackBullets_ta: [
      { label: "ஆதார் திருத்த வழிகாட்டி", href: "/services?category=utility" },
      { label: "ஸ்மார்ட் கார்டு & வாக்காளர் அட்டை", href: "/services?category=utility" },
      { label: "ஆவணப் பட்டியல்", href: "/documents" },
    ],
  },
  {
    id: "women-senior",
    matchIds: ["women-senior", "social-welfare", "pension"],
    matchKeywords: ["women-child-welfare", "women & child", "senior", "widow", "pension"],
    num: "09",
    title_en: "Women & Senior Support",
    title_ta: "மகளிர் & மூத்தோர்",
    href: "/services?category=women-senior",
    fallbackBullets_en: [
      { label: "Women Welfare Schemes", href: "/services?category=women-senior" },
      { label: "Social Security Aid", href: "/services?category=women-senior" },
      { label: "Doorstep Guidance", href: "/assistant" },
    ],
    fallbackBullets_ta: [
      { label: "மகளிர் நலத் திட்டங்கள்", href: "/services?category=women-senior" },
      { label: "முதியோர் & சமூக உதவி", href: "/services?category=women-senior" },
      { label: "எளிய வழிகாட்டுதல்", href: "/assistant" },
    ],
  },
  {
    id: "grievance",
    matchIds: ["grievance", "support", "feedback", "cat-grievance"],
    matchKeywords: ["grievance", "complaint", "helpline 1100"],
    num: "10",
    title_en: "Grievance & Support",
    title_ta: "புகார் & உதவி",
    href: "/help",
    fallbackBullets_en: [
      { label: "Citizen Help & FAQs", href: "/help" },
      { label: "Link & Info Feedback", href: "/help" },
      { label: "Application Support", href: "/track" },
    ],
    fallbackBullets_ta: [
      { label: "குடிமக்கள் உதவி & கேள்விகள்", href: "/help" },
      { label: "பிழை / தகவல் புகார்", href: "/help" },
      { label: "விண்ணப்ப கண்காணிப்பு", href: "/track" },
    ],
  },
  {
    id: "csc",
    matchIds: ["csc", "csc-centers", "slot-booking"],
    matchKeywords: ["csc-center", "slot-booking"],
    num: "11",
    title_en: "Nearby CSC Centers",
    title_ta: "அருகிலுள்ள CSC மையம்",
    href: "/book",
    fallbackBullets_en: [
      { label: "Movie-Style Slot Booking", href: "/book" },
      { label: "Online Slot Desk Seats", href: "/book" },
      { label: "Live Queue Tracking", href: "/track-booking" },
    ],
    fallbackBullets_ta: [
      { label: "திரையரங்கு பாணி ஸ்லாட் முன்பதிவு", href: "/book" },
      { label: "ஆன்லைன் இருக்கை தேர்வு", href: "/book" },
      { label: "நேரலை காத்திருப்பு நிலை", href: "/track-booking" },
    ],
  },
  {
    id: "ai-learning",
    matchIds: ["ai-learning", "guides"],
    matchKeywords: ["ai-assistant"],
    num: "12",
    title_en: "AI Assistant & Learning",
    title_ta: "AI வழிகாட்டி",
    href: "/assistant",
    fallbackBullets_en: [
      { label: "Ask in Tamil or English", href: "/assistant" },
      { label: "Verified G.O. Citations", href: "/assistant" },
      { label: "Step-by-Step Walkthroughs", href: "/services" },
    ],
    fallbackBullets_ta: [
      { label: "தமிழ் / ஆங்கிலத்தில் கேட்க", href: "/assistant" },
      { label: "அதிகாரப்பூர்வ ஆதாரங்கள்", href: "/assistant" },
      { label: "படிப்படியான வழிகாட்டி", href: "/services" },
    ],
  },
];

export const CORE_CATEGORY_MATCH_SET = new Set(
  CORE_SERVICE_CATEGORIES.flatMap((c) => [c.id, ...c.matchIds])
);

const SPECIALIZED_CHECK_ORDER = [
  "employment",
  "education",
  "healthcare",
  "agriculture",
  "business",
  "utility",
  "women-senior",
  "schemes",
  "grievance",
  "csc",
  "ai-learning",
];

/**
 * Deterministically maps each Service/Scheme to ONE exact primary Service Category ID.
 * Prevents double-counting across categories so sum(categoryCounts) === All Categories count.
 */
export function resolvePrimaryCategoryId(
  svc: GovernmentService,
  customCategories: ServiceCategory[] = []
): string {
  const catId = (svc.category_id || "").trim().toLowerCase();
  const catEn = (svc.category_en || "").trim().toLowerCase();

  // 1. Custom Admin-created categories always win when explicitly assigned
  const customMatch = customCategories.find(
    (c) =>
      c.id.toLowerCase() === catId ||
      (c.slug && c.slug.toLowerCase() === catId) ||
      (catEn && c.name_en.toLowerCase() === catEn)
  );
  if (customMatch) {
    return customMatch.id;
  }

  // 2. Explicit specialized core category_id (excluding broad catch-alls "services" & "schemes")
  for (const def of CORE_SERVICE_CATEGORIES) {
    if (def.id === "services" || def.id === "schemes") continue;
    if (def.matchIds.includes(catId) || def.matchIds.some((m) => catEn === m)) {
      return def.id;
    }
  }

  // 3. Classify using ONLY title & slug (never long description copy) into specialized domain categories
  const titleAndSlug = `${svc.slug || ""} ${svc.title_en || ""}`.toLowerCase();
  for (const coreId of SPECIALIZED_CHECK_ORDER) {
    const def = CORE_SERVICE_CATEGORIES.find((c) => c.id === coreId);
    if (!def) continue;
    if (def.matchKeywords.some((kw) => titleAndSlug.includes(kw))) {
      return def.id;
    }
  }

  // 4. Fallback to Schemes for welfare schemes, else Government Services
  if (svc.service_type === "scheme" || catId === "schemes") {
    return "schemes";
  }
  return "services";
}

export function matchServicesForCoreCategory(
  def: CoreCategoryDefinition,
  items: GovernmentService[],
  customCategories: ServiceCategory[] = []
): GovernmentService[] {
  return items.filter(
    (svc) => resolvePrimaryCategoryId(svc, customCategories) === def.id
  );
}

export function filterCustomAdminCategories(
  adminCategories: ServiceCategory[],
  items: GovernmentService[] = []
): ServiceCategory[] {
  return adminCategories.filter((cat) => {
    const idLow = cat.id.toLowerCase();
    const slugLow = (cat.slug || "").toLowerCase();
    if (CORE_CATEGORY_MATCH_SET.has(idLow) || CORE_CATEGORY_MATCH_SET.has(slugLow)) {
      return false;
    }
    if (NON_SERVICE_CATEGORY_IDS.has(idLow) || NON_SERVICE_CATEGORY_IDS.has(slugLow)) {
      return items.some(
        (svc) => svc.category_id === cat.id || svc.category_id === cat.slug
      );
    }
    return true;
  });
}
