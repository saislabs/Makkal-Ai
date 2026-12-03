export interface AdminKPI {
  label: string;
  label_ta: string;
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
  color: string;
}

export interface RecentActivity {
  id: string;
  type: "feedback" | "service_updated" | "user_registered" | "verification_approved";
  title: string;
  time: string;
  color: string;
}

export interface GovernmentSource {
  id: string;
  name: string;
  department: string;
  official_url: string;
  last_scraped_or_verified: string;
  status: "active" | "needs_review" | "broken";
  verified_services_count: number;
}

export interface CitizenFeedback {
  id: string;
  citizen_name: string;
  contact: string;
  service_topic: string;
  feedback_text: string;
  rating: number;
  date: string;
  status: "reviewed" | "pending";
}

export const ADMIN_KPIS: AdminKPI[] = [];

export const USER_GROWTH_DATA: Array<{ month: string; users: number; queries: number }> = [];

export const RECENT_ACTIVITIES: RecentActivity[] = [];

export const GOVERNMENT_SOURCES: GovernmentSource[] = [
  {
    id: "src-1",
    name: "Tamil Nadu e-Sevai Portal",
    department: "TNeGA (Information Technology and Digital Services)",
    official_url: "https://www.tnesevai.tn.gov.in",
    last_scraped_or_verified: "16 Apr 2025",
    status: "active",
    verified_services_count: 0,
  },
  {
    id: "src-2",
    name: "AnySale & Tamil Nilam Land Records",
    department: "Revenue and Disaster Management Department",
    official_url: "https://eservices.tn.gov.in",
    last_scraped_or_verified: "16 Apr 2025",
    status: "active",
    verified_services_count: 0,
  },
  {
    id: "src-3",
    name: "TN AgriNet & Uzhavan Portal",
    department: "Agriculture and Farmers Welfare Department",
    official_url: "https://tnagrisnet.tn.gov.in",
    last_scraped_or_verified: "15 Apr 2025",
    status: "active",
    verified_services_count: 0,
  },
  {
    id: "src-4",
    name: "Chief Minister's Comprehensive Health Insurance (CMCHIS)",
    department: "Health and Family Welfare Department",
    official_url: "https://www.cmchistn.com",
    last_scraped_or_verified: "16 Apr 2025",
    status: "active",
    verified_services_count: 0,
  },
  {
    id: "src-5",
    name: "UIDAI Aadhaar Citizen Portal",
    department: "Unique Identification Authority of India",
    official_url: "https://myaadhaar.uidai.gov.in",
    last_scraped_or_verified: "14 Apr 2025",
    status: "active",
    verified_services_count: 0,
  },
];

export const CITIZEN_FEEDBACK_LIST: CitizenFeedback[] = [];
