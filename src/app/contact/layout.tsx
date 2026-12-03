import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact & Citizen Support",
  description:
    "Contact SAISNOVA Technologies regarding MAKKAL AI public service guides, feedback, or corrections.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact & Citizen Support | MAKKAL AI",
    description:
      "Contact SAISNOVA Technologies regarding MAKKAL AI public service guides, feedback, or corrections.",
    url: "/contact",
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
