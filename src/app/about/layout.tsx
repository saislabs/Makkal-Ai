import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About – Independent Civic Guide by SAISNOVA Technologies",
  description:
    "Learn about MAKKAL AI's independent civic mission, verified Tamil Nadu public service catalog methodology, and SAISNOVA Technologies.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About MAKKAL AI | SAISNOVA Technologies",
    description:
      "Learn about MAKKAL AI's independent civic mission, verified Tamil Nadu public service catalog methodology, and SAISNOVA Technologies.",
    url: "/about",
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
