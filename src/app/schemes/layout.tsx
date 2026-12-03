import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tamil Nadu Welfare Schemes Directory",
  description:
    "Explore Tamil Nadu public welfare schemes including Kalaignar Magalir Urimai Thittam, Pudhumai Penn, and Tamil Pudhalvan eligibility guidelines.",
  alternates: { canonical: "/schemes" },
  openGraph: {
    title: "Tamil Nadu Welfare Schemes Directory | MAKKAL AI",
    description:
      "Explore Tamil Nadu public welfare schemes including Kalaignar Magalir Urimai Thittam, Pudhumai Penn, and Tamil Pudhalvan eligibility guidelines.",
    url: "/schemes",
  },
};

export default function SchemesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
