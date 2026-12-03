export type MessageRole = "user" | "assistant" | "system";

export interface CitationSource {
  title: string;
  url: string;
  verified_date?: string;
  department: string;
}

export type SourceCitation = CitationSource;

export interface SuggestedAction {
  label: string;
  url?: string;
  slug?: string;
  type: "link" | "service_guide" | "scheme_info" | "question";
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  content_ta?: string;
  content_en?: string;
  timestamp: string;
  verified_date?: string;
  source_citations?: CitationSource[];
  suggested_actions?: SuggestedAction[];
}

export interface SuggestedQuestion {
  id: string;
  text_ta: string;
  text_en: string;
  category: string;
}
