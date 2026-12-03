import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help & FAQs",
  description:
    "Frequently asked questions about using MAKKAL AI to discover Tamil Nadu certificates, eligibility rules, and official portals.",
  alternates: { canonical: "/help" },
  openGraph: {
    title: "Help & FAQs | MAKKAL AI",
    description:
      "Frequently asked questions about using MAKKAL AI to discover Tamil Nadu certificates, eligibility rules, and official portals.",
    url: "/help",
  },
};

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
