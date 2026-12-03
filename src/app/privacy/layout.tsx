import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy (Zero Data Retention)",
  description:
    "Read MAKKAL AI's zero-retention citizen privacy policy protecting public service queries and personal identifiers.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy (Zero Data Retention) | MAKKAL AI",
    description:
      "Read MAKKAL AI's zero-retention citizen privacy policy protecting public service queries and personal identifiers.",
    url: "/privacy",
  },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
