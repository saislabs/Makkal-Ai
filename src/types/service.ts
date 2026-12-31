import type { FaqItem, SeoMetadataFields } from "./seo";

export interface DocumentRequirement {
  id: string;
  name_en: string;
  name_ta: string;
  mandatory: boolean;
  description_en: string;
  description_ta: string;
}

export interface ApplicationStep {
  step: number;
  title_en: string;
  title_ta: string;
  desc_en: string;
  desc_ta: string;
  is_online: boolean;
  action_url?: string;
}

export type ServiceStatus =
  | "published"
  | "pending_verification"
  | "verified"
  | "rejected"
  | "archived"
  | "draft";

export interface GovernmentService {
  id: string;
  service_id?: string;
  service_type?: string;
  slug: string;
  title_en: string;
  title_ta: string;
  department_en: string;
  department_ta: string;
  category_id: string;
  category_en: string;
  category_ta: string;
  short_desc_en: string;
  short_desc_ta: string;
  detailed_desc_en: string;
  detailed_desc_ta: string;
  eligibility_en: string[];
  eligibility_ta: string[];
  required_documents: DocumentRequirement[];
  steps: ApplicationStep[];
  application_mode?: string;
  fee_amount: number;
  fee_en: string;
  fee_ta: string;
  processing_time_en: string;
  processing_time_ta: string;
  helpline_number?: string;
  district_availability?: string;
  benefits?: string;
  age_criteria?: string;
  income_criteria?: string;
  official_url: string;
  official_document_url?: string;
  portal_name_en: string;
  portal_name_ta: string;
  verification_date: string;
  last_verified_date?: string;
  verified_by: string;
  verification_notes?: string;
  verified_at?: string;
  source_reference: string;
  source_url?: string;
  source_timestamp?: string;
  status: ServiceStatus;
  is_popular: boolean;
  icon_name: string;
  documents?: any[];
  imported_at?: string;
  batch_id?: string;
  created_by?: string;
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}

export interface GovernmentScheme {
  id: string;
  slug: string;
  title_en: string;
  title_ta: string;
  department_en: string;
  department_ta: string;
  benefit_en: string;
  benefit_ta: string;
  target_audience_en: string;
  target_audience_ta: string;
  short_desc_en: string;
  short_desc_ta: string;
  eligibility_en: string[];
  eligibility_ta: string[];
  required_documents: DocumentRequirement[];
  official_url: string;
  status: ServiceStatus;
  verification_date: string;
  last_verified_date?: string;
  icon_name?: string;
  source_reference: string;
  faqs?: FaqItem[];
  seo?: SeoMetadataFields;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  name_en: string;
  name_ta: string;
  description_en: string;
  description_ta: string;
  icon_name: string;
  bg_color: string;
  badge_color: string;
  service_count: number;
}
