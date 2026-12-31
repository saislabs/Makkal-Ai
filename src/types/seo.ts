export type SupportedLocale = "ta" | "en";

export type ContentReviewStatus = "human_reviewed" | "needs_review" | "draft";

export type SeoEntityType =
  | "service"
  | "scheme"
  | "job"
  | "scholarship"
  | "document"
  | "guide"
  | "district";

export interface FaqItem {
  question_en: string;
  question_ta: string;
  answer_en: string;
  answer_ta: string;
}

export interface SeoMetadataFields {
  seo_title_en?: string;
  seo_title_ta?: string;
  meta_description_en?: string;
  meta_description_ta?: string;
  canonical_url?: string;
  og_image?: string;
  keywords_en?: string[];
  keywords_ta?: string[];
  noindex?: boolean;
  review_status?: ContentReviewStatus;
}

export type JobStatus = "active" | "closed" | "expired" | "draft";

export type JobCategory =
  | "tnpsc"
  | "tnusrb"
  | "teachers"
  | "banking"
  | "central_govt"
  | "state_govt";

export interface GovernmentJob {
  id: string;
  slug: string;
  title_en: string;
  title_ta: string;
  hiring_org_en: string;
  hiring_org_ta: string;
  category: JobCategory;
  employment_type: "FULL_TIME" | "CONTRACTOR" | "TEMPORARY" | "INTERN";
  qualification: string;
  district: string; // e.g., "All Tamil Nadu" or "Chennai"
  age_limit_en: string;
  age_limit_ta: string;
  vacancies_text: string;
  salary_text?: string; // Only when officially verified
  salary_min_inr?: number;
  salary_max_inr?: number;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD (validThrough)
  selection_process_en: string[];
  selection_process_ta: string[];
  exam_info_en: string;
  exam_info_ta: string;
  required_documents_en: string[];
  required_documents_ta: string[];
  guidance_steps_en: string[];
  guidance_steps_ta: string[];
  summary_en: string;
  summary_ta: string;
  official_notification_pdf?: string;
  official_apply_url: string;
  source_url: string;
  last_verified_date: string;
  published_at: string; // ISO date
  status: JobStatus;
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}

export interface ScholarshipRecord {
  id: string;
  slug: string;
  title_en: string;
  title_ta: string;
  department_en: string;
  department_ta: string;
  level: "School" | "Undergraduate" | "Postgraduate" | "All Higher Education";
  amount_en: string;
  amount_ta: string;
  summary_en: string;
  summary_ta: string;
  eligibility_en: string[];
  eligibility_ta: string[];
  documents_en: string[];
  documents_ta: string[];
  steps_en: string[];
  steps_ta: string[];
  official_url: string;
  source_url: string;
  last_verified_date: string;
  status: "published" | "draft" | "expired";
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}

export interface DocumentGuideRecord {
  id: string;
  slug: string;
  related_service_slug?: string;
  title_en: string;
  title_ta: string;
  direct_answer_en: string;
  direct_answer_ta: string;
  mandatory_docs: Array<{ name_en: string; name_ta: string; spec: string }>;
  optional_docs: Array<{ name_en: string; name_ta: string; spec: string }>;
  official_source_url: string;
  last_verified_date: string;
  status: "published" | "draft";
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}

export interface GuideArticleRecord {
  id: string;
  slug: string;
  article_type: "Article" | "NewsArticle";
  related_service_slug?: string;
  title_en: string;
  title_ta: string;
  direct_answer_en: string;
  direct_answer_ta: string;
  body_sections_en: Array<{ heading: string; content: string }>;
  body_sections_ta: Array<{ heading: string; content: string }>;
  steps_en: string[];
  steps_ta: string[];
  official_source_url: string;
  published_at: string;
  last_verified_date: string;
  status: "published" | "draft";
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}

export interface DistrictProfile {
  id: string;
  slug: string;
  name_en: string;
  name_ta: string;
  region_en: string;
  overview_en: string;
  overview_ta: string;
  popular_services: string[];
  collectorate_portal: string;
  helpline: string;
  last_verified_date: string;
  status: "published" | "draft";
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}
