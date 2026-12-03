import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Non-Government Disclaimer",
  description:
    "Terms of service and independent non-government information disclaimer for MAKKAL AI.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms & Non-Government Disclaimer | MAKKAL AI",
    description:
      "Terms of service and independent non-government information disclaimer for MAKKAL AI.",
    url: "/terms",
  },
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
