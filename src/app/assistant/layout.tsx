import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Public Service AI Assistant (Tamil & English)",
  description:
    "Ask bilingual questions about Tamil Nadu government certificates, welfare schemes, and official procedures with zero chat data retention.",
  alternates: { canonical: "/assistant" },
  openGraph: {
    title: "Public Service AI Assistant (Tamil & English) | MAKKAL AI",
    description:
      "Ask bilingual questions about Tamil Nadu government certificates, welfare schemes, and official procedures with zero chat data retention.",
    url: "/assistant",
  },
};

export default function AssistantLayout({ children }: { children: React.ReactNode }) {
  return children;
}
