import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tamil Nadu Government Services Directory",
  description:
    "Browse verified step-by-step application procedures, eligibility criteria, documents, and statutory fees for Tamil Nadu citizen services.",
  alternates: { canonical: "/services" },
  openGraph: {
    title: "Tamil Nadu Government Services Directory | MAKKAL AI",
    description:
      "Browse verified step-by-step application procedures, eligibility criteria, documents, and statutory fees for Tamil Nadu citizen services.",
    url: "/services",
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
